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
  if (wb === 0 && wc === 0 && wd === 0) {
    out[at] = skinJointAffineRow(t, a, 0, px, py, pz) * wa;
    out[at + 1] = skinJointAffineRow(t, a, 1, px, py, pz) * wa;
    out[at + 2] = skinJointAffineRow(t, a, 2, px, py, pz) * wa;
    return;
  }
  let x: number = wa !== 0 ? skinJointAffineRow(t, a, 0, px, py, pz) * wa : 0;
  let y: number = wa !== 0 ? skinJointAffineRow(t, a, 1, px, py, pz) * wa : 0;
  let z: number = wa !== 0 ? skinJointAffineRow(t, a, 2, px, py, pz) * wa : 0;
  if (wb !== 0) {
    x += skinJointAffineRow(t, b, 0, px, py, pz) * wb;
    y += skinJointAffineRow(t, b, 1, px, py, pz) * wb;
    z += skinJointAffineRow(t, b, 2, px, py, pz) * wb;
  }
  if (wc !== 0) {
    x += skinJointAffineRow(t, c, 0, px, py, pz) * wc;
    y += skinJointAffineRow(t, c, 1, px, py, pz) * wc;
    z += skinJointAffineRow(t, c, 2, px, py, pz) * wc;
  }
  if (wd !== 0) {
    x += skinJointAffineRow(t, d, 0, px, py, pz) * wd;
    y += skinJointAffineRow(t, d, 1, px, py, pz) * wd;
    z += skinJointAffineRow(t, d, 2, px, py, pz) * wd;
  }
  out[at] = x;
  out[at + 1] = y;
  out[at + 2] = z;
}
