/**
 * Ten bisections between zero and four starting from one over precomputed
 * sample pass scales, using a single-pass exact histogram on the 1/512 dyadic
 * grid that contains every scale tested by the ten bisections.
 */
export function chooseAlphaCoverageScale(
  passes: ArrayLike<number>,
  target: number,
): number {
  const total: number = passes.length;
  if (total === 0) {
    let least: number = 0;
    let most: number = 4;
    let scale: number = 1;
    for (let step: number = 0; step < 10; ++step) {
      if (0 < target) least = scale;
      else if (0 > target) most = scale;
      else break;
      scale = (least + most) / 2;
    }
    return scale;
  }
  // Every scale reached in 10 halvings of [0, 4] from 1 is m / 512 with m in [1, 2048].
  // Multiplying by 512 = 2^9 is exact in IEEE-754 binary64, so `x < m / 512` iff `floor(x * 512) + 1 <= m`.
  const prefix: Uint32Array = new Uint32Array(2049);
  for (let at: number = 0; at < total; ++at) {
    const value: number = passes[at]!;
    if (value < 0) ++prefix[0]!;
    else if (value < 4) ++prefix[Math.floor(value * 512) + 1]!;
  }
  for (let bin: number = 1; bin <= 2048; ++bin)
    prefix[bin] = prefix[bin]! + prefix[bin - 1]!;

  let least: number = 0;
  let most: number = 4;
  let scale: number = 1;
  for (let step: number = 0; step < 10; ++step) {
    const count: number = prefix[scale * 512]!;
    const coverage: number = count / total;
    if (coverage < target) least = scale;
    else if (coverage > target) most = scale;
    else break;
    scale = (least + most) / 2;
  }
  return scale;
}
