import { SKIN_CANCELLED_LENGTH } from "./SKIN_CANCELLED_LENGTH";

/**
 * Move one point or direction by the influences from `from` up to `to`, any
 * number of them, and write it into `out` at `at`.
 *
 * Linear blending sums `w K p`. Dual quaternion blending sums each influence
 * with the sign the table gives it, divides by the length of the rotation and
 * applies the result. A direction takes the linear part of the matrix, or the
 * rotation alone.
 *
 * Where the rotations cancel to the rounding of the shader, the vertex follows
 * its influence with the greatest weight, the first one on a tie, as the shader
 * does. A dual quaternion blend needs at least one influence.
 *
 * @param table The joint table.
 * @param offsets Each influence's offset in the table.
 * @param weights Each influence's weight.
 * @returns The length of the summed rotation, also where it cancels, and 1 for
 *   a linear blend. The shorter it is, the more the blend enlarges rounding.
 * @reference Ladislav Kavan, Steven Collins, Jiri Zara and Carol O'Sullivan, "Geometric Skinning with Approximate Dual Quaternion Blending", ACM Transactions on Graphics 27(4), 2008, Algorithm 1; https://doi.org/10.1145/1409625.1409627. The algorithm turns each influence to the side of one of the vertex; here `DualQuaternionSkeleton` gives a joint its sign once for the pose.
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
): number {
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
    return 1;
  }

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
    const w: number = weights[i]!;
    rx += w * table[o]!;
    ry += w * table[o + 1]!;
    rz += w * table[o + 2]!;
    rw += w * table[o + 3]!;
    dx += w * table[o + 4]!;
    dy += w * table[o + 5]!;
    dz += w * table[o + 6]!;
    dw += w * table[o + 7]!;
  }
  const length: number = Math.sqrt(rx * rx + ry * ry + rz * rz + rw * rw);
  let divisor: number = length;
  // The shader always sums the four influences of the attributes, empty or not.
  if (length <= (Math.max(4, to - from) + 1) * SKIN_CANCELLED_LENGTH) {
    let most: number = from;
    for (let i: number = from + 1; i < to; ++i)
      if (weights[i]! > weights[most]!) most = i;
    const o: number = offsets[most]! + 16;
    rx = table[o]!;
    ry = table[o + 1]!;
    rz = table[o + 2]!;
    rw = table[o + 3]!;
    dx = table[o + 4]!;
    dy = table[o + 5]!;
    dz = table[o + 6]!;
    dw = table[o + 7]!;
    divisor = Math.sqrt(rx * rx + ry * ry + rz * rz + rw * rw);
  }
  const scale: number = 1 / divisor;
  rx *= scale;
  ry *= scale;
  rz *= scale;
  rw *= scale;

  // v + 2 r x (r x v + w v), then the translation 2 (w d - dw r + r x d)
  const cx: number = ry * vz - rz * vy + rw * vx;
  const cy: number = rz * vx - rx * vz + rw * vy;
  const cz: number = rx * vy - ry * vx + rw * vz;
  x = vx + 2 * (ry * cz - rz * cy);
  y = vy + 2 * (rz * cx - rx * cz);
  z = vz + 2 * (rx * cy - ry * cx);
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
  return length;
}
