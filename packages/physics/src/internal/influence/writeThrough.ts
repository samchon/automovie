/**
 * Write the cubic that has given values at both ends of a piece and at its two thirds.
 *
 * It needs no rate. Against a function with an even fourth derivative it errs as
 * `s (s - 1/3) (s - 2/3) (s - 1)` over the shares `s` of the piece.
 *
 * @param at Where its four coefficients go, lowest order first, in seconds since its begin.
 * @param seconds Length of the piece, above 0.
 */
export function writeThrough(
  out: Float64Array,
  at: number,
  seconds: number,
  from: number,
  first: number,
  second: number,
  to: number,
): void {
  // Differences keep a constant value free of rounding in the higher orders.
  const a: number = first - from;
  const b: number = second - from;
  const c: number = to - from;
  out[at] = from;
  out[at + 1] = (18 * a - 9 * b + 2 * c) / (2 * seconds);
  out[at + 2] = (9 * (4 * b - 5 * a - c)) / (2 * seconds * seconds);
  out[at + 3] = (9 * (3 * a - 3 * b + c)) / (2 * seconds * seconds * seconds);
}
