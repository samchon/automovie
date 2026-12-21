import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { SKIN_STRETCH_STRIDE } from "./SKIN_STRETCH_STRIDE";
import { dualSkinHemisphereSign } from "./dualSkinHemisphereSign";

/**
 * Dual quaternion blend of one vertex from the table entries at offsets
 * `a..d`: align each influence to the largest-weight one (lowest slot on a
 * tie), sum, normalize by the rotation's length and apply; a direction takes
 * the rotation alone. Writes three numbers into `out` at `at`.
 *
 * With a stretch table, a point first moves to the weighted mean of its
 * influences' stretched images, the shader's scale phase; each influence's
 * stretch sits at its joint offset over `SKIN_JOINT_STRIDE` times
 * `SKIN_STRETCH_STRIDE`.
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
    const total: number = wa + wb + wc + wd;
    const sa: number = (a / SKIN_JOINT_STRIDE) * SKIN_STRETCH_STRIDE;
    const sb: number = (b / SKIN_JOINT_STRIDE) * SKIN_STRETCH_STRIDE;
    const sc: number = (c / SKIN_JOINT_STRIDE) * SKIN_STRETCH_STRIDE;
    const sd: number = (d / SKIN_JOINT_STRIDE) * SKIN_STRETCH_STRIDE;
    const qx: number =
      (wa * stretchRow(stretch, sa, px, py, pz) +
        wb * stretchRow(stretch, sb, px, py, pz) +
        wc * stretchRow(stretch, sc, px, py, pz) +
        wd * stretchRow(stretch, sd, px, py, pz)) /
      total;
    const qy: number =
      (wa * stretchRow(stretch, sa + 4, px, py, pz) +
        wb * stretchRow(stretch, sb + 4, px, py, pz) +
        wc * stretchRow(stretch, sc + 4, px, py, pz) +
        wd * stretchRow(stretch, sd + 4, px, py, pz)) /
      total;
    const qz: number =
      (wa * stretchRow(stretch, sa + 8, px, py, pz) +
        wb * stretchRow(stretch, sb + 8, px, py, pz) +
        wc * stretchRow(stretch, sc + 8, px, py, pz) +
        wd * stretchRow(stretch, sd + 8, px, py, pz)) /
      total;
    px = qx;
    py = qy;
    pz = qz;
  }
  let rx: number;
  let ry: number;
  let rz: number;
  let rw: number;
  let dx: number;
  let dy: number;
  let dz: number;
  let dw: number;
  if (wb === 0 && wc === 0 && wd === 0) {
    rx = wa * t[a + 16]!;
    ry = wa * t[a + 17]!;
    rz = wa * t[a + 18]!;
    rw = wa * t[a + 19]!;
    dx = wa * t[a + 20]!;
    dy = wa * t[a + 21]!;
    dz = wa * t[a + 22]!;
    dw = wa * t[a + 23]!;
  } else {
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
    if (wa !== 0) {
      const ka: number = a === p ? wa : dualSkinHemisphereSign(t, a, p) * wa;
      rx = ka * t[a + 16]!;
      ry = ka * t[a + 17]!;
      rz = ka * t[a + 18]!;
      rw = ka * t[a + 19]!;
      dx = ka * t[a + 20]!;
      dy = ka * t[a + 21]!;
      dz = ka * t[a + 22]!;
      dw = ka * t[a + 23]!;
    } else {
      rx = 0;
      ry = 0;
      rz = 0;
      rw = 0;
      dx = 0;
      dy = 0;
      dz = 0;
      dw = 0;
    }
    if (wb !== 0) {
      const kb: number = b === p ? wb : dualSkinHemisphereSign(t, b, p) * wb;
      rx += kb * t[b + 16]!;
      ry += kb * t[b + 17]!;
      rz += kb * t[b + 18]!;
      rw += kb * t[b + 19]!;
      dx += kb * t[b + 20]!;
      dy += kb * t[b + 21]!;
      dz += kb * t[b + 22]!;
      dw += kb * t[b + 23]!;
    }
    if (wc !== 0) {
      const kc: number = c === p ? wc : dualSkinHemisphereSign(t, c, p) * wc;
      rx += kc * t[c + 16]!;
      ry += kc * t[c + 17]!;
      rz += kc * t[c + 18]!;
      rw += kc * t[c + 19]!;
      dx += kc * t[c + 20]!;
      dy += kc * t[c + 21]!;
      dz += kc * t[c + 22]!;
      dw += kc * t[c + 23]!;
    }
    if (wd !== 0) {
      const kd: number = d === p ? wd : dualSkinHemisphereSign(t, d, p) * wd;
      rx += kd * t[d + 16]!;
      ry += kd * t[d + 17]!;
      rz += kd * t[d + 18]!;
      rw += kd * t[d + 19]!;
      dx += kd * t[d + 20]!;
      dy += kd * t[d + 21]!;
      dz += kd * t[d + 22]!;
      dw += kd * t[d + 23]!;
    }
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

/** One row of the stretch at `o` applied to the point. */
function stretchRow(
  s: Float64Array,
  o: number,
  px: number,
  py: number,
  pz: number,
): number {
  return s[o]! * px + s[o + 1]! * py + s[o + 2]! * pz + s[o + 3]!;
}
