/** Compare the seconds produced by addition in different phase orders. */
export function sameInstant(a: number, b: number): boolean {
  return Math.abs(a - b) <=
    16 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b));
}
