import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { SKIN_STRETCH_STRIDE } from "./SKIN_STRETCH_STRIDE";
import { dualSkinHemisphereSign } from "./dualSkinHemisphereSign";

/**
 * Dual quaternion blend of one vertex over eight influences (slots 0..7):
 * aligns each influence to the largest-weight slot (lowest slot on a tie),
 * sums, normalizes by rotation norm, and applies to the morphed/stretched
 * point or direction. Writes three numbers into `out` at `at`.
 */
export function blendDualSkinVertex8(
  t: Float64Array,
  offsets: ArrayLike<number>,
  weights: ArrayLike<number>,
  vx: number,
  vy: number,
  vz: number,
  point: boolean,
  out: Float32Array | Float64Array,
  at: number,
  stretch: Float64Array | null = null,
): void {
  let px: number = vx;
  let py: number = vy;
  let pz: number = vz;
  if (stretch !== null && point) {
    let total: number = 0;
    let qx: number = 0;
    let qy: number = 0;
    let qz: number = 0;
    for (let k: number = 0; k < 8; ++k) {
      const w: number = weights[k]!;
      if (w === 0) continue;
      total += w;
      const s: number = (offsets[k]! / SKIN_JOINT_STRIDE) * SKIN_STRETCH_STRIDE;
      qx +=
        w *
        (stretch[s]! * px +
          stretch[s + 1]! * py +
          stretch[s + 2]! * pz +
          stretch[s + 3]!);
      qy +=
        w *
        (stretch[s + 4]! * px +
          stretch[s + 5]! * py +
          stretch[s + 6]! * pz +
          stretch[s + 7]!);
      qz +=
        w *
        (stretch[s + 8]! * px +
          stretch[s + 9]! * py +
          stretch[s + 10]! * pz +
          stretch[s + 11]!);
    }
    if (total > 0) {
      px = qx / total;
      py = qy / total;
      pz = qz / total;
    }
  }
  let p: number = offsets[0]!;
  let best: number = weights[0]!;
  for (let k: number = 1; k < 8; ++k) {
    const w: number = weights[k]!;
    if (w > best) {
      best = w;
      p = offsets[k]!;
    }
  }
  let rx: number = 0;
  let ry: number = 0;
  let rz: number = 0;
  let rw: number = 0;
  let dx: number = 0;
  let dy: number = 0;
  let dz: number = 0;
  let dw: number = 0;
  for (let k: number = 0; k < 8; ++k) {
    const w: number = weights[k]!;
    if (w === 0) continue;
    const o: number = offsets[k]!;
    const a: number = o === p ? w : dualSkinHemisphereSign(t, o, p) * w;
    rx += a * t[o + 16]!;
    ry += a * t[o + 17]!;
    rz += a * t[o + 18]!;
    rw += a * t[o + 19]!;
    dx += a * t[o + 20]!;
    dy += a * t[o + 21]!;
    dz += a * t[o + 22]!;
    dw += a * t[o + 23]!;
  }
  const norm: number = Math.sqrt(rx * rx + ry * ry + rz * rz + rw * rw);
  rx /= norm;
  ry /= norm;
  rz /= norm;
  rw /= norm;
  dx /= norm;
  dy /= norm;
  dz /= norm;
  dw /= norm;

  const cx: number = ry * pz - rz * py + rw * px;
  const cy: number = rz * px - rx * pz + rw * py;
  const cz: number = rx * py - ry * px + rw * pz;
  let x: number = px + 2 * (ry * cz - rz * cy);
  let y: number = py + 2 * (rz * cx - rx * cz);
  let z: number = pz + 2 * (rx * cy - ry * cx);
  if (point) {
    x += 2 * (rw * dx - dw * rx + (ry * dz - rz * dy));
    y += 2 * (rw * dy - dw * ry + (rz * dx - rx * dz));
    z += 2 * (rw * dz - dw * rz + (rx * dy - ry * dx));
  }
  out[at] = x;
  out[at + 1] = y;
  out[at + 2] = z;
}
