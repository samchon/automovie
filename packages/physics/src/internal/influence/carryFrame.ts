/**
 * Write a frame that moves inside another one as a frame in the world.
 *
 * Its speed is that of its place in the carrier, plus its own. `out` may be the array of
 * either, but not their place in it.
 */
export function carryFrame(
  carrier: Float64Array,
  from: number,
  own: Float64Array,
  at: number,
  out: Float64Array,
  to: number,
): void {
  const [wx, wy, wz]: [number, number, number] = [
    carrier[from + 15],
    carrier[from + 16],
    carrier[from + 17],
  ];
  for (let row: number = 0; row < 3; ++row) {
    const [a, b, c]: [number, number, number] = [
      carrier[from + 3 + 3 * row],
      carrier[from + 4 + 3 * row],
      carrier[from + 5 + 3 * row],
    ];
    out[to + row] = a * own[at] + b * own[at + 1] + c * own[at + 2];
    for (let column: number = 0; column < 3; ++column)
      out[to +
        3 +
        3 * row +
        column] =
        a * own[at +
        3 +
        column] + b * own[at +
        6 +
        column] + c * own[at +
        9 +
        column];
    out[to +
      12 +
      row] =
      carrier[from +
      12 +
      row] + a * own[at +
      12] + b * own[at +
      13] + c * own[at +
      14];
    out[to +
      15 +
      row] =
      carrier[from +
      15 +
      row] + a * own[at +
      15] + b * own[at +
      16] + c * own[at +
      17];
  }
  const [x, y, z]: [number, number, number] = [
    out[to],
    out[to + 1],
    out[to + 2],
  ];
  out[to + 12] += wy * z - wz * y;
  out[to + 13] += wz * x - wx * z;
  out[to + 14] += wx * y - wy * x;
  for (let row: number = 0; row < 3; ++row)
    out[to +
    row] += carrier[from +
    row];
}
