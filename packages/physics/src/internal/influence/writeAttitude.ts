/** Write the rotation matrix of a quaternion of any length above 0, row by row. */
export function writeAttitude(
  x: number,
  y: number,
  z: number,
  w: number,
  out: Float64Array,
  at: number,
): void {
  const s: number = 2 / (x * x + y * y + z * z + w * w);
  out[at] = 1 - s * (y * y + z * z);
  out[at + 1] = s * (x * y - w * z);
  out[at + 2] = s * (x * z + w * y);
  out[at + 3] = s * (x * y + w * z);
  out[at + 4] = 1 - s * (x * x + z * z);
  out[at + 5] = s * (y * z - w * x);
  out[at + 6] = s * (x * z - w * y);
  out[at + 7] = s * (y * z + w * x);
  out[at + 8] = 1 - s * (x * x + y * y);
}
