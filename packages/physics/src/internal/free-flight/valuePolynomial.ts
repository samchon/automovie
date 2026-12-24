/** Read a polynomial, lowest order first. */
export function valuePolynomial(
  coefficients: readonly number[],
  at: number,
): number {
  let value: number = 0;
  for (let order: number = coefficients.length -
    1; order >= 0; --order)
    value = value * at + coefficients[order];
  return value;
}
