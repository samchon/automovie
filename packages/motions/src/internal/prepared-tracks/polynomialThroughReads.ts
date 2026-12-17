import { NEWTON_BASIS } from "./NEWTON_BASIS";
import { advanceNewtonBasis } from "./advanceNewtonBasis";

/**
 * Recover ascending polynomial coefficients from equally spaced reads.
 *
 * Newton's forward differences (Hildebrand 1974, section 4.3) expand each
 * falling factorial in the sample index. Scaling by degree/span converts
 * the polynomial to seconds. A single read gives the held constant.
 */
export function polynomialThroughReads(
  reads: readonly number[],
  span: number,
): number[] {
  const degree: number = reads.length - 1;
  const differences: number[] = [...reads];
  if (degree <= 0) {
    // The original accumulation starts at +0, including for a held −0.
    if (degree === 0 && differences[0] === 0) differences[0] = 0;
    return differences;
  }
  const coefficients: number[] = new Array<number>(reads.length).fill(0);
  // The falling factorial x (x - 1) ... (x - k + 1) over k!, by ascending power.
  let scratch: number[] | undefined;
  for (let k: number = 0; k <= degree; ++k) {
    const factorial: readonly number[] = scratch === undefined
      ? NEWTON_BASIS[k]!
      : scratch;
    const difference: number = differences[0]!;
    for (let p: number = 0; p <= k; ++p)
      coefficients[p]! += difference * factorial[p]!;
    if (k === degree) break;
    for (let i: number = 0; i < degree - k; ++i)
      differences[i] = differences[i + 1]! - differences[i]!;
    if (k + 1 >= NEWTON_BASIS.length)
      advanceNewtonBasis(scratch ??= [...factorial], k);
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
        value =
          Number.isFinite(scale) ? value * scale : (value / span) * degree;
    coefficients[power] = value;
  }
  return coefficients;
}
