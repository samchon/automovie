/** Read six times the signed volume between four points. */
export function sizeCell(
  places: Float64Array,
  a: number,
  b: number,
  c: number,
  d: number,
): number {
  const [u, v, w]: readonly (readonly number[])[] = [b, c, d].map((point) =>
    [0, 1, 2].map((axis) => places[3 * point + axis] - places[3 * a + axis]),
  );
  return u[0] * (v[1] * w[2] -
    v[2] * w[1]) +
    u[1] * (v[2] * w[0] -
    v[0] * w[2]) +
    u[2] * (v[0] * w[1] -
    v[1] * w[0]);
}
