/**
 * A coordinate as its path name: the shortest form after rounding away the
 * binary noise of `index * step`, such as `0.30000000000000004`.
 */
export function format(value: number): string {
  return String(Number(value.toPrecision(12)));
}
