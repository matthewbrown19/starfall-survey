import { FLIGHT, REWARDS, SIMULATION, SYSTEM, TAU } from './config.js';
import { prepareFinds, record } from './discoveries.js';
import { sequence, shuffled } from './random.js';

export const WORLDS = {
  ocean: ['Pelagos', 'Ocean world', 87, '#75b9cd'],
  desert: ['Sirocco', 'Desert world', 83, '#e9a36e'],
  ice: ['Nacre', 'Ice world', 76, '#a6e4ec'],
  jungle: ['Viridia', 'Jungle world', 92, '#8cb792'],
  giant: ['Vespera', 'Ringed giant', 139, '#e8b38e'],
  lava: ['Pyre', 'Lava world', 73, '#ee795b'],
  crystal: ['Iolite', 'Crystal world', 84, '#af91dc'],
  dust: ['Orison', 'Crater world', 68, '#c4aa96'],
  storm: ['Tethra', 'Storm giant', 110, '#80b7a6'],
  salt: ['Solenne', 'Salt world', 84, '#e0d5b0'],
  carbon: ['Merrow', 'Carbon world', 80, '#bb9ead'],
  garden: ['Florin', 'Garden world', 86, '#a5c17e']
};
const REGIONS = ['Lyra Reach', 'Vela Sound', 'Orpheus Drift', 'Calla Deep', 'Carina Vale', 'Aster Reach', 'Mira Sound'];

export function generateSystem(seed) {
  const rng = sequence(seed);
  const count = 10 + ((seed + 2) % 3);
  const inner = shuffled(['ocean', 'desert', 'ice', 'jungle'], rng);
  const outer = shuffled(['lava', 'crystal', 'dust', 'storm', 'salt'], rng);
  const order = [...inner, 'giant', ...outer, 'carbon', 'garden'].slice(0, count);
  const phase = rng.range(-2, -0.3);
  const planets = order.map((kind, i) => {
    const [name, className, radius, color] = WORLDS[kind];
    const distance = SYSTEM.inner + i * SYSTEM.spacing + rng.range(-SYSTEM.jitter, SYSTEM.jitter);
    const angle = phase + i * 2.39996 + rng.range(-0.19, 0.19);
    const value = REWARDS.base + i * REWARDS.perOrbit + rng.integer(0, REWARDS.jitter);
    return {
      id: kind, kind, name, className, color, radius, orbit: i + 1, distance, value,
      x: Math.cos(angle) * distance, y: Math.sin(angle) * distance,
      seed: rng.integer(1, 0x7fffffff), known: i === 0, surveyed: false,
      hazard: i === count - 3, warned: false, finds: prepareFinds(kind, i, value, rng)
    };
  });
  const first = planets[0];
  const station = { id: 'home', name: 'Port Meridian', x: first.x - 465, y: first.y + 125, radius: 38 };
  if (Math.hypot(station.x, station.y) < 350) station.y -= 465;
  const belts = planets.filter((_, i) => i % 2 === 0).map((p, i) => {
    const angle = rng.range(0, TAU);
    const x = p.x + Math.cos(angle) * (p.radius + 245), y = p.y + Math.sin(angle) * (p.radius + 245);
    const rocks = Array.from({ length: rng.integer(7, 12) }, () => ({
      x: x + rng.range(-125, 125), y: y + rng.range(-73, 73), r: rng.range(8, 22),
      spin: rng.range(0, TAU), seed: rng.integer(0, 65535), ice: rng.unit() > 0.49
    }));
    return { id: 'belt' + i, name: p.name+' ice belt', kind: 'belt', x, y, rocks, stock: FLIGHT.mineralReserve, mined: 0, known: false };
  });
  return {
    seed, name: REGIONS[seed % REGIONS.length], planets, belts, station,
    star: { id: 'star', name: 'Helion', x: 0, y: 0, radius: 112 },
    extent: planets.at(-1).distance + SYSTEM.outerMargin
  };
}

export function openExpedition(seed) {
  const system = generateSystem(seed >>> 0);
  const x = system.station.x + 68, y = system.station.y - 30;
  const state = {
    system, screen: 'title', chartOrigin: 'title', elapsed: 0, remaining: SIMULATION.window,
    ship: { x, y, vx: 0, vy: 0, angle: -0.18, thrust: 0, fuel: FLIGHT.tank, docked: true },
    camera: { x, y }, fx: sequence(seed + 1307), particles: [], pulses: [], cooldown: 0,
    cargo: 0, banked: 0, dockCount: 0, findCount: 0, visits: [], log: [], sounds: [],
    targetId: system.planets[0].id, richId: null, banner: null, impact: 0,
    nearbyBelt: null, mining: false, minedFuel: 0, report: null, reason: '', jetClock: 0
  };
  record(state, 'Flight plan opened', system.station.name, 0, 'Locate a signal and return to bank the readings.');
  return state;
}

export function targetOf(state) {
  return state.system.planets.find(p => p.id === state.targetId)
    || state.system.belts.find(b => b.id === state.targetId) || state.system.station;
}

export function closestIce(state) {
  const stocked = state.system.belts.filter(b => b.known && b.stock > 0.1);
  const distance = b => Math.hypot(b.x-state.ship.x,b.y-state.ship.y);
  return stocked.sort((a,b) => distance(a)-distance(b))[0];
}
