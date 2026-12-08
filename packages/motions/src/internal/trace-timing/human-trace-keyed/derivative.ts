/** Differentiate a polynomial whose argument is the unit interval. */
export function derivative(coefficients: readonly number[]): number[] {
  return coefficients.slice(1).map(
    (value: number, power: number): number => (power + 1) * value,
  );
}
