/**
 * Recover ascending polynomial coefficients from equally spaced reads.
 *
 * Newton's forward differences (Hildebrand 1974, section 4.3) expand each
 * falling factorial in the sample index. Scaling by degree/span converts
 * the polynomial to seconds. A single read gives the held constant.
 */
export const polynomialThroughReads: (
  reads: readonly number[],
  span: number,
) => number[] = (() => {
  // The normalized falling factorials depend only on the order. Retain at
  // most 28 numbers through degree six, the largest prepared motion degree.
  const rows: number[] = [1];
  return function recover(reads: readonly number[], span: number): number[] {
    const degree: number = reads.length - 1;
    const differences: number[] = [...reads];
    if (degree <= 0) {
      // The original accumulation starts at +0, including for a held −0.
      if (degree === 0 && differences[0] === 0) differences[0] = 0;
      return differences;
    }
    const coefficients: number[] = new Array<number>(reads.length).fill(0);
    // The falling factorial x (x - 1) ... (x - k + 1) over k!, by ascending power.
    const shared: boolean = degree <= 6;
    const factorial: number[] = shared ? rows : [1];
    let start: number = 0;
    for (let k: number = 0; k <= degree; ++k) {
      const difference: number = differences[0]!;
      for (let p: number = 0; p <= k; ++p)
        coefficients[p]! += difference * factorial[start + p]!;
      if (k === degree) break;
      for (let i: number = 0; i < degree - k; ++i)
        differences[i] = differences[i + 1]! - differences[i]!;
      // Build the next row only on first demand. Above the prepared
      // degree limit use one private row and overwrite it in place.
      const next: number = shared ? start + k + 1 : 0;
      if (!shared || next === factorial.length) {
        // Multiply by (x − k)/(k + 1) in descending order to keep both inputs.
        factorial[next + k + 1] = factorial[start + k]! / (k + 1);
        for (let p: number = k; p > 0; --p)
          factorial[next + p] = factorial[start + p - 1]! / (k + 1) -
            (factorial[start + p]! * k) / (k + 1);
        factorial[next] = 0;
      }
      start = next;
    }
    const scale: number = degree / span;
    for (let power: number = 1; power <= degree; ++power) {
      let value: number = coefficients[power]!;
      if (value === 0) continue;
      const factor: number = Math.pow(scale, power);
      // The scale raised to a power can overflow or become subnormal even
      // when the scaled coefficient is normal. Apply one factor at a time.
      if (Number.isFinite(factor) && factor >= 2 ** -1022) value *= factor;
      else
        for (let i: number = 0; i < power; ++i)
          value = Number.isFinite(scale) ? value * scale : (value / span) * degree;
      coefficients[power] = value;
    }
    return coefficients;
  };
})();
