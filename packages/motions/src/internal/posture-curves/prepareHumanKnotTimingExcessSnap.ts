/**
 * A coordinate's fourth derivative's magnitude.
 * Parameter c: Its coefficients.
 * Parameter T: The quintic's duration.
 * Returns: The reader at the quintic's own s.
 */
export function prepareHumanKnotTimingExcessSnap(
  c: readonly number[],
  T: number,
): (
  s: number,
) => number {
  const constant: number = 24 * c[4]!;
  const linear: number = 120 * c[5]!;
  const fourth: number = T ** 4;
  return (s: number): number =>
    Math.abs((constant + linear * (s / T)) / fourth);
}
