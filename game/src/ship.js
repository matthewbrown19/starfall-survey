import { FLIGHT, SCANNER, REWARDS } from './config.js';
import { record, settleMission, surveyPlanet } from './discoveries.js';

export function courseEstimate(state, target) {
  const { ship, system } = state;
  const cruiseCost = distance => Math.ceil(distance * FLIGHT.burn / FLIGHT.topSpeed);
  const outbound = cruiseCost(Math.hypot(target.x - ship.x, target.y - ship.y));
  const homeward = cruiseCost(Math.hypot(target.x - system.station.x, target.y - system.station.y));
  return { outbound, homeward, total: outbound + homeward };
}

export function bankAtStation(state) {
  const deposit = state.cargo;
  state.banked += deposit;
  state.cargo = 0;
  state.ship.fuel = FLIGHT.tank;
  state.ship.vx = state.ship.vy = 0;
  state.ship.docked = true;
  state.dockCount++;
  state.sounds.push('dock');
  record(state, 'Docking complete', state.system.station.name, 0, `${deposit} Data banked. Tanks full.`, 'dock');
  state.banner = { title: 'Docking complete', body: state.system.station.name, data: 0,
    detail: `${deposit} Data banked. Tanks full.`, age: 0, kind: 'dock' };
}

function turnAndThrust(state, input, dt) {
  const s = state.ship;
  let dx = input.x, dy = input.y;
  if (!dx && !dy && input.pointerBurn && input.aim !== null) {
    dx = Math.cos(input.aim);
    dy = Math.sin(input.aim);
  }
  const magnitude = Math.hypot(dx, dy);
  const heading = input.aim ?? (magnitude ? Math.atan2(dy, dx) : s.angle);
  const error = Math.atan2(Math.sin(heading - s.angle), Math.cos(heading - s.angle));
  s.angle += Math.max(-FLIGHT.turning * dt, Math.min(FLIGHT.turning * dt, error));
  s.thrust = magnitude && !input.brake ? 1 : 0;
  if (s.thrust) {
    s.vx += dx / magnitude * FLIGHT.acceleration * dt;
    s.vy += dy / magnitude * FLIGHT.acceleration * dt;
    s.fuel = Math.max(0, s.fuel - FLIGHT.burn * dt);
    s.docked = false;
  }
  const speed = Math.hypot(s.vx, s.vy);
  const drag = Math.exp(-(input.brake ? FLIGHT.brakeDrag : FLIGHT.drag) * dt);
  const factor = Math.min(1, FLIGHT.topSpeed / (speed || 1)) * drag;
  s.vx *= factor;
  s.vy *= factor;
  if (input.brake && speed > FLIGHT.brakeStop) s.fuel = Math.max(0, s.fuel - FLIGHT.brakeBurn * dt);
  if (input.brake && speed <= FLIGHT.brakeStop) s.vx = s.vy = 0;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  const distance = Math.hypot(s.x, s.y);
  if (distance > state.system.extent) {
    s.x *= state.system.extent / distance;
    s.y *= state.system.extent / distance;
    const outward = (s.x * s.vx + s.y * s.vy) / state.system.extent;
    if (outward > 0) {
      s.vx -= outward * s.x / state.system.extent;
      s.vy -= outward * s.y / state.system.extent;
    }
  }
}

export function exhaustParticle(state, age = 0) {
  const s = state.ship, rng = state.fx;
  const a = s.angle + Math.PI + rng.range(-0.21, 0.21), v = rng.range(60, 165);
  const side = rng.pick([-7, 7]);
  const vx = Math.cos(a) * v, vy = Math.sin(a) * v;
  return {
    x: s.x - 19 * Math.cos(s.angle) - side * Math.sin(s.angle) + (vx - s.vx * 0.78) * age,
    y: s.y - 19 * Math.sin(s.angle) + side * Math.cos(s.angle) + (vy - s.vy * 0.78) * age,
    vx: vx + s.vx * 0.22, vy: vy + s.vy * 0.22,
    age, life: rng.range(0.34, 0.88), radius: rng.range(1.3, 3.8)
  };
}

function updateInstruments(state, input, dt) {
  const s = state.ship;
  state.cooldown = Math.max(0, state.cooldown - dt);
  if (input.scan && state.cooldown === 0) {
    state.pulses.push({ x: s.x, y: s.y, r: 0, hits: new Set() });
    state.cooldown = SCANNER.interval;
    state.sounds.push('scan');
  }
  for (const pulse of state.pulses) pulse.r += SCANNER.speed * dt;
  state.pulses = state.pulses.filter(p => p.r < SCANNER.reach);
  for (const p of state.system.planets) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    const pulse = state.pulses.find(w => Math.hypot(w.x - p.x, w.y - p.y) <= w.r + p.radius);
    const pinged = Boolean(pulse);
    if (pinged && !pulse.hits.has(p.id)) {
      pulse.hits.add(p.id);
      p.known = true;
      p.echoUntil = state.elapsed + SCANNER.echo;
    }
    if (!p.surveyed && (d <= p.radius + SCANNER.orbit || (pinged && d <= p.radius + SCANNER.close))) surveyPlanet(state, p);
  }
}

function beltOperations(state, input, dt) {
  const s = state.ship, speed = Math.hypot(s.vx, s.vy);
  state.nearbyBelt = null;
  state.mining = false;
  for (const belt of state.system.belts) {
    if (state.pulses.some(p => Math.hypot(belt.x - p.x, belt.y - p.y) < p.r)) belt.known = true;
    if (Math.hypot(s.x - belt.x, s.y - belt.y) > 255) continue;
    let gap = Infinity;
    for (const rock of belt.rocks) gap = Math.min(gap, Math.hypot(s.x - rock.x, s.y - rock.y) - rock.r);
    if (gap < 11 && speed > FLIGHT.impactSpeed && state.impact <= 0) {
      state.impact = FLIGHT.impactGrace;
      state.remaining -= FLIGHT.impactTime;
      s.vx *= -0.28;
      s.vy *= -0.28;
      record(state, 'Debris strike', 'Ice belt', 0, `Recalibration cost ${FLIGHT.impactTime}s.`, 'hazard');
      state.sounds.push('impact');
    }
    if (gap > FLIGHT.mineReach || belt.stock <= 0) continue;
    state.nearbyBelt = belt;
    belt.known = true;
    if (input.mine && speed <= FLIGHT.mineSpeed && s.fuel < FLIGHT.tank) {
      const amount = Math.min(FLIGHT.mineRate * dt, belt.stock, FLIGHT.tank - s.fuel);
      s.fuel += amount;
      state.minedFuel += amount;
      belt.stock -= amount;
      if (belt.mined === 0) record(state, 'Ice tap opened', 'Ice belt', 0, 'Hold extraction while drifting slowly.', 'cache');
      belt.mined += amount;
      state.mining = true;
    }
  }
}

export function advanceFlight(state, input, dt) {
  const s = state.ship;
  state.elapsed += dt;
  state.remaining -= dt;
  state.impact = Math.max(0, state.impact - dt);
  if (state.banner && (state.banner.age += dt) >= REWARDS.bannerSeconds) state.banner = null;
  turnAndThrust(state, input, dt);
  updateInstruments(state, input, dt);
  beltOperations(state, input, dt);
  const solarDistance = Math.hypot(s.x, s.y);
  if (solarDistance < state.system.star.radius + 18 && state.impact === 0) {
    s.vx = s.x / (solarDistance || 1) * 240;
    s.vy = s.y / (solarDistance || 1) * 240;
    state.impact = FLIGHT.impactGrace;
    state.remaining -= FLIGHT.starTime;
    record(state, 'Thermal overload', 'Helion', 0, `Emergency cooling cost ${FLIGHT.starTime}s.`, 'hazard');
    state.sounds.push('impact');
  }
  const port = state.system.station;
  const inside = Math.hypot(s.x - port.x, s.y - port.y) <= FLIGHT.dockRing;
  if (inside && !s.docked && (!s.thrust || s.fuel === 0) && (Math.hypot(s.vx, s.vy) <= FLIGHT.dockSpeed || s.fuel === 0)) bankAtStation(state);
  if (!inside) s.docked = false;
  if (s.docked && state.visits.length === state.system.planets.length) settleMission(state, 'complete');
  else if (state.remaining <= 0) {
    state.remaining = 0;
    settleMission(state, 'clock');
  } else if (s.fuel <= 0 && !inside) settleMission(state, 'adrift');
  state.jetClock += dt * (s.thrust ? 35 : 0);
  while (state.jetClock >= 1) {
    state.particles.push(exhaustParticle(state));
    state.jetClock--;
  }
  for (const p of state.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  state.particles = state.particles.filter(p => p.age < p.life);
  const follow = 1 - Math.exp(-3.4 * dt);
  state.camera.x += (s.x + s.vx * 0.42 - state.camera.x) * follow;
  state.camera.y += (s.y + s.vy * 0.42 - state.camera.y) * follow;
}
