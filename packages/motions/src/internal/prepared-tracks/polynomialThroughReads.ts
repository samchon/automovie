/*
 * Newton's forward differences (Hildebrand 1974, section 4.3) expand each
 * falling factorial in the sample index. Scaling that index by degree/span
 * expresses the same polynomial in the segment's seconds.
 */
/**
 * Recover ascending polynomial coefficients from equally spaced reads.
 *
 * Read both ends of the span. A single read gives the held constant.
 */
export function polynomialThroughReads(
  reads: readonly number[],
  span: number,
): number[] {
  const degree: number = reads.length - 1;
  const differences: number[] = [...reads];
  const coefficients: number[] = new Array<number>(reads.length).fill(0);
  // The falling factorial x (x - 1) ... (x - k + 1) over k!, by ascending power.
  let factorial: number[] = [1];
  for (let k: number = 0; k <= degree; ++k) {
    const difference: number = differences[0]!;
    for (let p: number = 0; p < factorial.length; ++p)
      coefficients[p]! += difference * factorial[p]!;
    for (let i: number = 0; i < degree - k; ++i)
      differences[i] = differences[i + 1]! - differences[i]!;
    const next: number[] = new Array<number>(factorial.length + 1).fill(0);
    for (let p: number = 0; p < factorial.length; ++p) {
      next[p + 1]! += factorial[p]! / (k + 1);
      next[p]! -= (factorial[p]! * k) / (k + 1);
    }
    factorial = next;
  }
  const scale: number = degree === 0 ? 1 : degree / span;
  return coefficients.map(
    (coefficient: number, power: number): number =>
      coefficient * Math.pow(scale, power),
  );
}
