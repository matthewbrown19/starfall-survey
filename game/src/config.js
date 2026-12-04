export const TAU = Math.PI * 2;
export const SIMULATION = { step: 1 / 60, window: 300, defaultSeed: 7, maxFrame: 0.16 };
export const SYSTEM = { inner: 620, spacing: 325, jitter: 55, outerMargin: 1150 };
export const FLIGHT = {
  tank: 100, acceleration: 265, topSpeed: 335, drag: 0.085, turning: 4.3,
  burn: 1.95, brakeDrag: 2.8, brakeBurn: 0.48, brakeStop: 2, dockSpeed: 77, dockRing: 119,
  mineReach: 94, mineSpeed: 69, mineRate: 4, mineralReserve: 18,
  impactSpeed: 105, impactTime: 6, impactGrace: 3, starTime: 9
};
export const SCANNER = { speed: 550, reach: 1100, interval: 2.55, orbit: 68, close: 235, echo: 3.4 };
export const REWARDS = {
  base: 28, perOrbit: 12, jitter: 6, cache: 24, stormDelay: 12,
  recovery: 0.5, adriftRecovery: 0.25, bannerSeconds: 4.5
};
export const GRADES = [
  [0.83, 'Atlas Laureate'], [0.60, 'Star Cartographer'], [0.36, 'Deepfield Ranger'],
  [0.14, 'Orbital Scout'], [0, 'Signal Cadet']
];
export const CHART = { sidebar: 292, margin: 30 };
export const INK = { paper: '#f3ecdf', amber: '#f3b579', mint: '#80ddce', blue: '#8caac4' };
export const pad = (n, length = 2) => String(n).padStart(length, '0');
export function clockText(seconds) {
  const tick = Math.max(0, Math.ceil(seconds));
  return pad(Math.floor(tick / 60)) + ':' + pad(tick % 60);
}
