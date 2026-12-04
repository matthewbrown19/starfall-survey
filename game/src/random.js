export function sequence(seed) {
  let state = (seed ^ 0x95f24dab) >>> 0 || 1;
  const unit = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  return {
    unit,
    range: (low, high) => low + (high - low) * unit(),
    integer: (low, high) => low + Math.floor(unit() * (high - low + 1)),
    pick: (items) => items[Math.floor(unit() * items.length)]
  };
}

export function shuffled(items, rng) {
  const result = items.slice();
  for (let last = result.length - 1; last > 0; last--) {
    const other = rng.integer(0, last);
    [result[other], result[last]] = [result[last], result[other]];
  }
  return result;
}

export function noiseField(seed) {
  const random = sequence(seed);
  const grid = Float32Array.from({ length: 16384 }, () => random.unit());
  return (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
    const row = (iy & 127) << 7, next = ((iy + 1) & 127) << 7;
    const left = ix & 127, right = (ix + 1) & 127;
    const top = grid[row + left] * (1 - a) + grid[row + right] * a;
    return top * (1 - b) + (grid[next + left] * (1 - a) + grid[next + right] * a) * b;
  };
}
