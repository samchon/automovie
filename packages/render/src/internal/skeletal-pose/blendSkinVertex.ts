import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { SKIN_STRETCH_STRIDE } from "./SKIN_STRETCH_STRIDE";

/**
 * Move one point or direction by the influences from `from` up to `to`, any
 * number of them, and write it into `out` at `at`.
 *
 * Linear blending sums `w K p`. Dual quaternion blending turns each influence
 * into the hemisphere of the first one, sums, divides by the length of the
 * rotation and applies the result. A direction takes the linear part of the
 * matrix, or the rotation alone.
 *
 * With a stretch table, a point of a dual quaternion skin first moves to the
 * weighted mean of its influences' stretched images. A joint's stretch sits at
 * its joint offset over `SKIN_JOINT_STRIDE` times `SKIN_STRETCH_STRIDE`.
 *
 * @param table The joint table.
 * @param offsets Each influence's offset in the table.
 * @param weights Each influence's weight, a vertex's largest one first.
 * @reference Ladislav Kavan, Steven Collins, Jiri Zara and Carol O'Sullivan, "Geometric Skinning with Approximate Dual Quaternion Blending", ACM Transactions on Graphics 27(4), 2008, Algorithm 1; https://doi.org/10.1145/1409625.1409627
 */
export function blendSkinVertex(
  table: Float64Array,
  offsets: Int32Array,
  weights: Float64Array,
  from: number,
  to: number,
  dual: boolean,
  vx: number,
  vy: number,
  vz: number,
  point: boolean,
  out: Float32Array | Float64Array,
  at: number,
  stretch: Float64Array | null,
): void {
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  if (!dual) {
    const one: number = point ? 1 : 0;
    for (let i: number = from; i < to; ++i) {
      const w: number = weights[i]!;
      const o: number = offsets[i]!;
      x +=
        w * (table[o]! * vx +
        table[o +
        4]! * vy +
        table[o +
        8]! * vz +
        table[o +
        12]! * one);
      y +=
        w * (table[o +
        1]! * vx +
        table[o +
        5]! * vy +
        table[o +
        9]! * vz +
        table[o +
        13]! * one);
      z +=
        w * (table[o +
        2]! * vx +
        table[o +
        6]! * vy +
        table[o +
        10]! * vz +
        table[o +
        14]! * one);
    }
    out[at] = x;
    out[at + 1] = y;
    out[at + 2] = z;
    return;
  }

  let px: number = vx;
  let py: number = vy;
  let pz: number = vz;
  if (stretch !== null && point) {
    let total: number = 0;
    for (let i: number = from; i < to; ++i) {
      const w: number = weights[i]!;
      const s: number = (offsets[i]! / SKIN_JOINT_STRIDE) * SKIN_STRETCH_STRIDE;
      total += w;
      x +=
        w * (stretch[s]! * vx +
        stretch[s +
        1]! * vy +
        stretch[s +
        2]! * vz +
        stretch[s +
        3]!);
      y +=
        w * (stretch[s +
        4]! * vx +
        stretch[s +
        5]! * vy +
        stretch[s +
        6]! * vz +
        stretch[s +
        7]!);
      z +=
        w * (stretch[s +
        8]! * vx +
        stretch[s +
        9]! * vy +
        stretch[s +
        10]! * vz +
        stretch[s +
        11]!);
    }
    px = x / total;
    py = y / total;
    pz = z / total;
  }

  const p: number = offsets[from]! + 16;
  const qx: number = table[p]!;
  const qy: number = table[p + 1]!;
  const qz: number = table[p + 2]!;
  const qw: number = table[p + 3]!;
  let rx: number = 0;
  let ry: number = 0;
  let rz: number = 0;
  let rw: number = 0;
  let dx: number = 0;
  let dy: number = 0;
  let dz: number = 0;
  let dw: number = 0;
  for (let i: number = from; i < to; ++i) {
    const o: number = offsets[i]! + 16;
    const ax: number = table[o]!;
    const ay: number = table[o + 1]!;
    const az: number = table[o + 2]!;
    const aw: number = table[o + 3]!;
    const w: number =
      ax * qx + ay * qy + az * qz + aw * qw < 0 ? -weights[i]! : weights[i]!;
    rx += w * ax;
    ry += w * ay;
    rz += w * az;
    rw += w * aw;
    dx += w * table[o + 4]!;
    dy += w * table[o + 5]!;
    dz += w * table[o + 6]!;
    dw += w * table[o + 7]!;
  }
  const scale: number = 1 / Math.sqrt(rx * rx + ry * ry + rz * rz + rw * rw);
  rx *= scale;
  ry *= scale;
  rz *= scale;
  rw *= scale;

  // v + 2 r x (r x v + w v), then the translation 2 (w d - dw r + r x d)
  const cx: number = ry * pz - rz * py + rw * px;
  const cy: number = rz * px - rx * pz + rw * py;
  const cz: number = rx * py - ry * px + rw * pz;
  x = px + 2 * (ry * cz - rz * cy);
  y = py + 2 * (rz * cx - rx * cz);
  z = pz + 2 * (rx * cy - ry * cx);
  if (point) {
    dx *= scale;
    dy *= scale;
    dz *= scale;
    dw *= scale;
    x += 2 * (rw * dx - dw * rx + (ry * dz - rz * dy));
    y += 2 * (rw * dy - dw * ry + (rz * dx - rx * dz));
    z += 2 * (rw * dz - dw * rz + (rx * dy - ry * dx));
  }
  out[at] = x;
  out[at + 1] = y;
  out[at + 2] = z;
}
