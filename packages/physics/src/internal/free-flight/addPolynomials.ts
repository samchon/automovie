/** Add a multiple of a polynomial to another one, lowest order first. */
export function addPolynomials(
  a: readonly number[],
  b: readonly number[],
  share: number,
): number[] {
  return Array.from(
    { length: Math.max(a.length, b.length) },
    (_, order) => (a[order] ?? 0) + share * (b[order] ?? 0),
  );
}
