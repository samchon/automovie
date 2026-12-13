import { skinJointAffineRow } from "./skinJointAffineRow";

/**
 * Weighted sum of `K_j p` over eight influences (slots 0..7) for a point, or
 * its linear part for a direction. Writes three numbers into `out` at `at`.
 */
export function blendLinearSkinVertex8(
  t: Float64Array,
  offsets: ArrayLike<number>,
  weights: ArrayLike<number>,
  px: number,
  py: number,
  pz: number,
  out: Float32Array | Float64Array,
  at: number,
  point: boolean = true,
): void {
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (let k: number = 0; k < 8; ++k) {
    const w: number = weights[k]!;
    if (w === 0) continue;
    const o: number = offsets[k]!;
    if (point) {
      x += skinJointAffineRow(t, o, 0, px, py, pz) * w;
      y += skinJointAffineRow(t, o, 1, px, py, pz) * w;
      z += skinJointAffineRow(t, o, 2, px, py, pz) * w;
    } else {
      x += (t[o]! * px + t[o + 4]! * py + t[o + 8]! * pz) * w;
      y += (t[o + 1]! * px + t[o + 5]! * py + t[o + 9]! * pz) * w;
      z += (t[o + 2]! * px + t[o + 6]! * py + t[o + 10]! * pz) * w;
    }
  }
  out[at] = x;
  out[at + 1] = y;
  out[at + 2] = z;
}
