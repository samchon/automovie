/**
 * Dual quaternion blend of one vertex from the table entries at offsets
 * `a..d`: align each influence to the largest-weight one (lowest slot on a
 * tie), sum, normalize by the rotation's length and apply; a direction takes
 * the rotation alone. Writes three numbers into `out` at `at`.
 */
export function blendDualSkinVertex(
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
  point: boolean,
  out: Float32Array | Float64Array,
  at: number,
): void {
  let p: number = a;
  let best: number = wa;
  if (wb > best) {
    best = wb;
    p = b;
  }
  if (wc > best) {
    best = wc;
    p = c;
  }
  if (wd > best) p = d;
  const ka: number = aligned(t, a, p) * wa;
  const kb: number = aligned(t, b, p) * wb;
  const kc: number = aligned(t, c, p) * wc;
  const kd: number = aligned(t, d, p) * wd;
  let rx: number =
    ka * t[a + 16]! + kb * t[b + 16]! + kc * t[c + 16]! + kd * t[d + 16]!;
  let ry: number =
    ka * t[a + 17]! + kb * t[b + 17]! + kc * t[c + 17]! + kd * t[d + 17]!;
  let rz: number =
    ka * t[a + 18]! + kb * t[b + 18]! + kc * t[c + 18]! + kd * t[d + 18]!;
  let rw: number =
    ka * t[a + 19]! + kb * t[b + 19]! + kc * t[c + 19]! + kd * t[d + 19]!;
  let dx: number =
    ka * t[a + 20]! + kb * t[b + 20]! + kc * t[c + 20]! + kd * t[d + 20]!;
  let dy: number =
    ka * t[a + 21]! + kb * t[b + 21]! + kc * t[c + 21]! + kd * t[d + 21]!;
  let dz: number =
    ka * t[a + 22]! + kb * t[b + 22]! + kc * t[c + 22]! + kd * t[d + 22]!;
  let dw: number =
    ka * t[a + 23]! + kb * t[b + 23]! + kc * t[c + 23]! + kd * t[d + 23]!;
  const norm: number = Math.sqrt(rx * rx + ry * ry + rz * rz + rw * rw);
  rx /= norm;
  ry /= norm;
  rz /= norm;
  rw /= norm;
  dx /= norm;
  dy /= norm;
  dz /= norm;
  dw /= norm;

  // v + 2 r x (r x v + w v), then the translation 2 (w d - dw r + r x d)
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

/**
 * -1 when the rotation at `o` lies in the other hemisphere from the pivot's at
 * `p`, else 1.
 */
function aligned(t: Float64Array, o: number, p: number): number {
  return t[o + 16]! * t[p + 16]! +
    t[o + 17]! * t[p + 17]! +
    t[o + 18]! * t[p + 18]! +
    t[o + 19]! * t[p + 19]! <
    0
    ? -1
    : 1;
}
