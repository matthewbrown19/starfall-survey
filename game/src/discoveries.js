import { FLIGHT, GRADES, REWARDS, SIMULATION } from './config.js';

export const FIELD_NOTES = {
  ocean: ['Singing thermocline', 'A warm current carries a repeating three-note call.'],
  desert: ['Glass caravans', 'Silicate spires stand in a line across the dunes.'],
  ice: ['Buried aurora', 'Charged ice holds light below the frozen crust.'],
  jungle: ['Breathing canopy', 'An entire hemisphere exhales at dusk.'],
  lava: ['Obsidian tides', 'Streams of black glass rise with the nearest moon.'],
  giant: ['Shepherd moons', 'Two hidden moons comb a bright lane through the rings.'],
  crystal: ['Prismatic vaults', 'Hollow crystals split the starlight into seven echoes.'],
  dust: ['Hollow caldera', 'An extinct crater shelters a pressure-sealed chamber.'],
  storm: ['Polar engine', 'A self-sustaining vortex turns around a quiet eye.'],
  salt: ['Fossil shoreline', 'White terraces trace the outline of a vanished sea.'],
  carbon: ['Diamond rain', 'A shower of diamond grains sweeps the night side.'],
  garden: ['Spore sails', 'Airborne colonies tack across the upper atmosphere.']
};
const ARCHIVE = [
  ['Silent observatory', 'An ancient aperture is still aligned to a missing star.'],
  ['Derelict beacon', 'A weathered relay transmits its final observation.'],
  ['Iridium veins', 'A spectral return outlines a seam of rare metal.'],
  ['Tidal resonator', 'A natural stone arch hums in orbital resonance.']
];
const SPECIAL = {
  chart: ['Chart fragment', 'A partial atlas locates the richest outstanding signal.'],
  cache: ['Fuel cache', 'A sealed reserve transfers propellant to the Kestrel.'],
  warning: ['Hazard advisory', 'A drifting buoy charts an unstable ion front.']
};

export function prepareFinds(kind, index, yieldData, rng) {
  const entries = [{ type: 'signature', note: FIELD_NOTES[kind] }];
  const guaranteed = ['chart', 'cache', 'warning'][index];
  if (guaranteed) entries.push({ type: guaranteed, note: SPECIAL[guaranteed] });
  else if (rng.unit() < 0.68) entries.unshift({ type: 'relic', note: rng.pick(ARCHIVE) });
  if (index > 2 && rng.unit() < 0.31 && entries.length < 3) {
    const type = rng.pick(['cache', 'chart']);
    entries.unshift({ type, note: SPECIAL[type] });
  }
  const share = Math.floor(yieldData / entries.length);
  return entries.map(({ type, note }, i) => ({
    type, title: note[0], description: note[1],
    data: share + (i === entries.length - 1 ? yieldData % entries.length : 0)
  }));
}

export function record(state, label, body, data = 0, detail = '', kind = 'system') {
  state.log.push({ label, body, data, detail, kind, time: Math.floor(state.elapsed) });
}

export function nearestUnvisited(state) {
  const { ship } = state;
  const targets = state.system.planets.filter(p => !p.surveyed);
  targets.sort((a, b) => Math.hypot(a.x - ship.x, a.y - ship.y) - Math.hypot(b.x - ship.x, b.y - ship.y));
  return targets[0] || state.system.station;
}

function applyFinding(state, find) {
  if (find.type === 'cache') {
    const filled = Math.min(REWARDS.cache, FLIGHT.tank - state.ship.fuel);
    state.ship.fuel += filled;
    return filled >= 0.5 ? `Recovered ${Math.round(filled)} fuel.` : 'Tanks already full.';
  }
  if (find.type === 'chart') {
    const target = state.system.planets.filter(p => !p.surveyed).sort((a, b) => b.value - a.value)[0];
    state.richId = target?.id ?? null;
    if (target) {
      target.known = true;
      return `Rich signal marked at ${target.name}.`;
    }
  }
  if (find.type === 'warning') {
    const target = state.system.planets.find(p => p.hazard && !p.surveyed);
    if (target) {
      target.warned = target.known = true;
      return `${target.name} marked. Ion front costs ${REWARDS.stormDelay}s.`;
    }
  }
  return find.description;
}

export function surveyPlanet(state, planet) {
  if (planet.surveyed) return false;
  planet.known = planet.surveyed = true;
  state.visits.push(planet.id);
  if (state.richId === planet.id) state.richId = null;
  if (planet.hazard) {
    state.remaining = Math.max(0, state.remaining - REWARDS.stormDelay);
    record(state, 'Ion front', planet.name, 0, `Instruments offline for ${REWARDS.stormDelay}s.`, 'hazard');
  }
  for (const find of planet.finds) {
    state.cargo += find.data;
    state.findCount++;
    const detail = applyFinding(state, find);
    record(state, find.title, planet.name, find.data, detail, find.type);
    state.banner = { title: find.title, body: planet.name, detail, data: find.data, age: 0, kind: find.type };
  }
  if (state.targetId === planet.id) state.targetId = nearestUnvisited(state).id;
  state.sounds.push('discover');
  return true;
}

export function settleMission(state, reason) {
  state.screen = 'end';
  state.reason = reason;
  state.ship.thrust = 0;
  const fraction = reason === 'adrift' ? REWARDS.adriftRecovery : REWARDS.recovery;
  const relay = Math.floor(state.cargo * fraction);
  const credited = state.banked + relay;
  const capacity = state.system.planets.reduce((a, p) => a + p.value, 0);
  const grade = GRADES.find(([threshold]) => credited >= capacity * threshold);
  state.report = {
    credited, relay, rank: grade[1], tier: GRADES.length - GRADES.indexOf(grade),
    duration: Math.min(SIMULATION.window, Math.round(state.elapsed))
  };
  record(state, 'Transmission closed', 'Kestrel', 0, `${credited} Data accepted by the atlas.`);
  state.sounds.push('end');
}
