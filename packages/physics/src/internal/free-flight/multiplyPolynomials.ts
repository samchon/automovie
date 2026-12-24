/** Multiply two polynomials, lowest order first. */
export function multiplyPolynomials(
  a: readonly number[],
  b: readonly number[],
): number[] {
  const out: number[] = Array.from(
    { length: a.length + b.length - 1 },
    () => 0,
  );
  for (const [i, one] of a.entries())
    for (const [j, other] of b.entries())
    out[i +
    j] +=
    one * other;
  return out;
}
