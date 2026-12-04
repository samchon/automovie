/*
 * The polynomial of degree `reads.length - 1` through reads equally spaced over
 * one segment of `span` seconds, the first at its start and the last at its
 * end, as coefficients by ascending power of the segment's own seconds.
 *
 * Newton's forward-difference form (F. B. Hildebrand, "Introduction to
 * Numerical Analysis", 2nd ed., 1974, section 4.3): with x the read's index,
 * p(x) = sum_k (delta^k f_0 / k!) x (x - 1) ... (x - k + 1); each falling
 * factorial is expanded into powers of x, and x = t * degree / span turns them
 * into powers of seconds. It reproduces a polynomial of that degree exactly, so
 * reading a prepared engine curve's segment at its own degree recovers that
 * segment's coefficients without a second spline.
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
