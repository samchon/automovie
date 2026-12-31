import { writeAttitude } from "./writeAttitude";

/** Convert position, quaternion and their rates to a moving frame, for a quaternion of any nonzero length. */
export function writeMoveFrame(
  values: Float64Array,
  rates: Float64Array,
  out: Float64Array,
  at: number,
): void {
  const [px, py, pz, x, y, z, w] = values;
  const [vx, vy, vz, dx, dy, dz, dw] = rates;
  out[at] = px;
  out[at + 1] = py;
  out[at + 2] = pz;
  writeAttitude(x, y, z, w, out, at + 3);
  out[at + 12] = vx;
  out[at + 13] = vy;
  out[at + 14] = vz;
  const s: number = 2 / (x * x + y * y + z * z + w * w);
  out[at + 15] = s * (w * dx - dw * x + y * dz - z * dy);
  out[at + 16] = s * (w * dy - dw * y + z * dx - x * dz);
  out[at + 17] = s * (w * dz - dw * z + x * dy - y * dx);
}
