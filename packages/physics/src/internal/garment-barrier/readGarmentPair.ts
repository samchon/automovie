/** Write a pair's `u`, `w` and `v` from packed XYZ values. */
export function readGarmentPair(
  edges: boolean,
  vertices: readonly number[],
  values: ArrayLike<number>,
  out: Float64Array,
): void {
  const i0: number = 3 * vertices[0]!;
  const i1: number = 3 * vertices[1]!;
  const i2: number = 3 * vertices[2]!;
  const i3: number = 3 * vertices[3]!;
  if (edges) {
    const a0x: number = values[i0]!;
    const a0y: number = values[i0 + 1]!;
    const a0z: number = values[i0 + 2]!;
    const b0x: number = values[i2]!;
    const b0y: number = values[i2 + 1]!;
    const b0z: number = values[i2 + 2]!;
    out[0] = values[i1]! - a0x;
    out[1] = values[i1 + 1]! - a0y;
    out[2] = values[i1 + 2]! - a0z;
    out[3] = values[i3]! - b0x;
    out[4] = values[i3 + 1]! - b0y;
    out[5] = values[i3 + 2]! - b0z;
    out[6] = a0x - b0x;
    out[7] = a0y - b0y;
    out[8] = a0z - b0z;
  } else {
    const t0x: number = values[i1]!;
    const t0y: number = values[i1 + 1]!;
    const t0z: number = values[i1 + 2]!;
    out[0] = values[i2]! - t0x;
    out[1] = values[i2 + 1]! - t0y;
    out[2] = values[i2 + 2]! - t0z;
    out[3] = values[i3]! - t0x;
    out[4] = values[i3 + 1]! - t0y;
    out[5] = values[i3 + 2]! - t0z;
    out[6] = values[i0]! - t0x;
    out[7] = values[i0 + 1]! - t0y;
    out[8] = values[i0 + 2]! - t0z;
  }
}
