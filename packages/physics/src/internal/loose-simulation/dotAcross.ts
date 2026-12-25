/** Multiply two speeds without their parts along a unit normal. */
export function dotAcross(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  n: ArrayLike<number>,
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] -
    (a[0] * n[0] +
    a[1] * n[1] +
    a[2] * n[2]) * (b[0] * n[0] +
    b[1] * n[1] +
    b[2] * n[2]);
}
