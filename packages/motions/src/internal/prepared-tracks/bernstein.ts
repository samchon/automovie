/** Read the coefficient of one Bernstein basis function from unit powers. */
export function bernstein(
  powers: readonly number[],
  degree: number,
  i: number,
): number {
  let result: number = 0;
  let ratio: number = 1;
  for (let k: number = 0; k <= i; ++k) {
    result += ratio * powers[k]!;
    ratio = (ratio * (i - k)) / (degree - k);
  }
  return result;
}
