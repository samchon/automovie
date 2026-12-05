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
    affine(t, a, 0, px, py, pz) * wa +
    affine(t, b, 0, px, py, pz) * wb +
    affine(t, c, 0, px, py, pz) * wc +
    affine(t, d, 0, px, py, pz) * wd;
  out[at + 1] =
    affine(t, a, 1, px, py, pz) * wa +
    affine(t, b, 1, px, py, pz) * wb +
    affine(t, c, 1, px, py, pz) * wc +
    affine(t, d, 1, px, py, pz) * wd;
  out[at + 2] =
    affine(t, a, 2, px, py, pz) * wa +
    affine(t, b, 2, px, py, pz) * wb +
    affine(t, c, 2, px, py, pz) * wc +
    affine(t, d, 2, px, py, pz) * wd;
}

/**
 * Row `row` of the joint at `o` applied to the point, `(K_j p)[row]`.
 */
function affine(
  t: Float64Array,
  o: number,
  row: number,
  px: number,
  py: number,
  pz: number,
): number {
  return (
    t[o + row]! * px +
    t[o + 4 + row]! * py +
    t[o + 8 + row]! * pz +
    t[o + 12 + row]!
  );
}
