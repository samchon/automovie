import { skinJointAffineRow } from "./skinJointAffineRow";

/**
 * Weighted sum of `K_j p` over the four influences at offsets `a..d`, Three's
 * linear blend over normalized weights. Writes three numbers into `out` at
 * `at`.
 */
export function blendLinearSkinVertex(
  t: Float64Array,
  a: number,
  b: number,
  c: number,
  d: number,
  wa: number,
  wb: number,
  wc: number,
  wd: number,
  px: number,
  py: number,
  pz: number,
  out: Float32Array,
  at: number,
): void {
  out[at] =
    skinJointAffineRow(t, a, 0, px, py, pz) * wa +
    skinJointAffineRow(t, b, 0, px, py, pz) * wb +
    skinJointAffineRow(t, c, 0, px, py, pz) * wc +
    skinJointAffineRow(t, d, 0, px, py, pz) * wd;
  out[at + 1] =
    skinJointAffineRow(t, a, 1, px, py, pz) * wa +
    skinJointAffineRow(t, b, 1, px, py, pz) * wb +
    skinJointAffineRow(t, c, 1, px, py, pz) * wc +
    skinJointAffineRow(t, d, 1, px, py, pz) * wd;
  out[at + 2] =
    skinJointAffineRow(t, a, 2, px, py, pz) * wa +
    skinJointAffineRow(t, b, 2, px, py, pz) * wb +
    skinJointAffineRow(t, c, 2, px, py, pz) * wc +
    skinJointAffineRow(t, d, 2, px, py, pz) * wd;
}
