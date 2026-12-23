/**
 * Read one channel of a grid between its cell centres.
 *
 * Beyond the outermost centres the edge cells continue.
 *
 * @param values Row-major cells with `channels` values each.
 * @param x Place in cells from the left edge of the grid.
 * @param y Place in cells from its top edge.
 */
export function samplePhotoGrid(
  values: Float32Array,
  width: number,
  height: number,
  channels: number,
  channel: number,
  x: number,
  y: number,
): number {
  const u: number = Math.min(Math.max(x - 0.5, 0), width - 1);
  const v: number = Math.min(Math.max(y - 0.5, 0), height - 1);
  const left: number = Math.floor(u),
    top: number = Math.floor(v);
  const right: number = Math.min(left + 1, width - 1),
    bottom: number = Math.min(top + 1, height - 1);
  function row(at: number): number {
    const a: number = values[channels * (at * width + left) + channel]!;
    const b: number = values[channels * (at * width + right) + channel]!;
    return a + (b - a) * (u - left);
  }
  const upper: number = row(top);
  return upper + (row(bottom) - upper) * (v - top);
}
