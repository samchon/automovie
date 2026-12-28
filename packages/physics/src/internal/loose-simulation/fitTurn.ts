import { multiplyTurns } from "./multiplyTurns";
import { readPrincipal } from "./readPrincipal";
import { turnAbout } from "./turnAbout";

/** Most rounds until the turn is found. */
const ROUNDS: number = 64;

/**
 * Local `SO(3)` Newton step magnitude (radians, ~3.4 deg) below which applying
 * the quadratic Newton update leaves final shortest orientation error well
 * within the `<= 0.5 deg` (`8.727e-3 rad`) visual rotation policy even on
 * highly anisotropic or sheared point clouds.
 */
const NEWTON_STOP: number = 0.06;

/** Maximum accepted `SO(3)` Newton step magnitude (radians) before falling back to scalar damping. */
const NEWTON_TRUST: number = 0.75;

/** Fallback scalar-damped stopping threshold when the Hessian is singular/semidefinite. */
const FITS: number = 1 / 1_073_741_824;

/** Maximum 180 deg axis flips allowed to reach the positive singular-value octant (at most 2 suffice in 3D). */
const MAX_FLIPS: number = 3;

/**
 * Find the turn that brings some points of a shape nearest to their places.
 *
 * Uses exact `3x3` symmetric `SO(3)` Lie-algebra Newton steps (`H = tr(M) I - sym(M)`),
 * escapes non-PSD Hessians (half-turns, near-half-turns, thin full-rank shapes, and saddle
 * stationary points) via cancellation-free exact `180 deg` flips about principal axes of `H`
 * whenever `Δtr > 0`, and stops once the quadratic Newton step certifies final shortest
 * orientation error within `<= 0.5 deg`.
 *
 * @param from Places on the shape, three numbers for each point.
 * @param to Places in the world.
 * @param turn A turn from which the search begins.
 * @param stepTurn Optional deterministic axis-angle quaternion seam.
 * @param readAxes Optional deterministic symmetric 3x3 eigensolver seam.
 * @returns A unit quaternion.
 * @reference Müller, Bender, Chentanez and Macklin, A robust method to extract the rotational
 *   part of deformations, Motion in Games 2016.
 */
export function fitTurn(
  from: Float64Array,
  to: Float64Array,
  turn: readonly number[],
  stepTurn: typeof turnAbout = turnAbout,
  readAxes: typeof readPrincipal = readPrincipal,
): readonly number[] {
  const count: number = from.length / 3;
  if (count === 0) return turn;
  let thenX: number = 0;
  let thenY: number = 0;
  let thenZ: number = 0;
  let nowX: number = 0;
  let nowY: number = 0;
  let nowZ: number = 0;
  for (let p: number = 0; p < count; ++p) {
    const i: number = 3 * p;
    thenX += from[i]!;
    thenY += from[i + 1]!;
    thenZ += from[i + 2]!;
    nowX += to[i]!;
    nowY += to[i + 1]!;
    nowZ += to[i + 2]!;
  }
  const invCount: number = 1 / count;
  thenX *= invCount;
  thenY *= invCount;
  thenZ *= invCount;
  nowX *= invCount;
  nowY *= invCount;
  nowZ *= invCount;

  // Columns of the cross-covariance matrix `S = Σ (to - now) (from - then)^T`.
  let s00: number = 0;
  let s01: number = 0;
  let s02: number = 0;
  let s10: number = 0;
  let s11: number = 0;
  let s12: number = 0;
  let s20: number = 0;
  let s21: number = 0;
  let s22: number = 0;
  for (let p: number = 0; p < count; ++p) {
    const i: number = 3 * p;
    const fx: number = from[i]! - thenX;
    const fy: number = from[i + 1]! - thenY;
    const fz: number = from[i + 2]! - thenZ;
    const tx: number = to[i]! - nowX;
    const ty: number = to[i + 1]! - nowY;
    const tz: number = to[i + 2]! - nowZ;
    s00 += tx * fx;
    s01 += ty * fx;
    s02 += tz * fx;
    s10 += tx * fy;
    s11 += ty * fy;
    s12 += tz * fy;
    s20 += tx * fz;
    s21 += ty * fz;
    s22 += tz * fz;
  }

  let found: readonly number[] = turn;
  let flips: number = 0;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const qx: number = found[0]!;
    const qy: number = found[1]!;
    const qz: number = found[2]!;
    const qw: number = found[3]!;
    // Columns of rotation matrix R(found): r0 = R e_x, r1 = R e_y, r2 = R e_z.
    const xx: number = 2 * qx * qx;
    const yy: number = 2 * qy * qy;
    const zz: number = 2 * qz * qz;
    const xy: number = 2 * qx * qy;
    const xz: number = 2 * qx * qz;
    const yz: number = 2 * qy * qz;
    const wx: number = 2 * qw * qx;
    const wy: number = 2 * qw * qy;
    const wz: number = 2 * qw * qz;

    const r0x: number = 1 - yy - zz;
    const r0y: number = xy + wz;
    const r0z: number = xz - wy;
    const r1x: number = xy - wz;
    const r1y: number = 1 - xx - zz;
    const r1z: number = yz + wx;
    const r2x: number = xz + wy;
    const r2y: number = yz - wx;
    const r2z: number = 1 - xx - yy;

    // M = R S^T: entry M_{ab} = Σ_k (R e_k)_a * S_{k, b}.
    const m00: number = r0x * s00 + r1x * s10 + r2x * s20;
    const m01: number = r0x * s01 + r1x * s11 + r2x * s21;
    const m02: number = r0x * s02 + r1x * s12 + r2x * s22;
    const m10: number = r0y * s00 + r1y * s10 + r2y * s20;
    const m11: number = r0y * s01 + r1y * s11 + r2y * s21;
    const m12: number = r0y * s02 + r1y * s12 + r2y * s22;
    const m20: number = r0z * s00 + r1z * s10 + r2z * s20;
    const m21: number = r0z * s01 + r1z * s11 + r2z * s21;
    const m22: number = r0z * s02 + r1z * s12 + r2z * s22;

    const mx: number = m12 - m21;
    const my: number = m20 - m02;
    const mz: number = m01 - m10;

    // Exact SO(3) Hessian H = tr(M) I - (M + M^T) / 2; solve via 3x3 Cholesky when strictly SPD.
    const h00: number = m11 + m22;
    const h11: number = m00 + m22;
    const h22: number = m00 + m11;
    const h01: number = -0.5 * (m01 + m10);
    const h02: number = -0.5 * (m02 + m20);
    const h12: number = -0.5 * (m12 + m21);

    let sx: number = 0;
    let sy: number = 0;
    let sz: number = 0;
    let spd: boolean = false;
    let usedNewton: boolean = false;
    if (h00 > 0) {
      const l00: number = Math.sqrt(h00);
      const l10: number = h01 / l00;
      const l20: number = h02 / l00;
      const d1: number = h11 - l10 * l10;
      if (d1 > 0) {
        const l11: number = Math.sqrt(d1);
        const l21: number = (h12 - l20 * l10) / l11;
        const d2: number = h22 - l20 * l20 - l21 * l21;
        if (d2 > 0) {
          spd = true;
          if (mx === 0 && my === 0 && mz === 0) break;
          const l22: number = Math.sqrt(d2);
          const y0: number = mx / l00;
          const y1: number = (my - l10 * y0) / l11;
          const y2: number = (mz - l20 * y0 - l21 * y1) / l22;
          const x2: number = y2 / l22;
          const x1: number = (y1 - l21 * x2) / l11;
          const x0: number = (y0 - l10 * x1 - l20 * x2) / l00;
          const xSq: number = x0 * x0 + x1 * x1 + x2 * x2;
          if (xSq < NEWTON_TRUST * NEWTON_TRUST) {
            sx = x0;
            sy = x1;
            sz = x2;
            usedNewton = true;
          } else {
            // Clamp the strictly SPD Newton ascent direction to the trust-region radius
            // so anisotropic twist modes advance rapidly without falling back to 1/aspect^2 scalar steps.
            const clamp: number = NEWTON_TRUST / Math.sqrt(xSq);
            sx = x0 * clamp;
            sy = x1 * clamp;
            sz = x2 * clamp;
          }
        }
      }
    }
    if (!spd) {
      // Non-SPD Hessian: test exact cancellation-free Δtr(u) along principal axes of H
      // so thin full-rank shapes (e.g. ε = 2^-22, H_min = -4ε^2) escape 180 deg saddles
      // while true rank-deficient shapes (collinear/planar, Δtr <= 0) never flip spuriously.
      const mScale: number =
        Math.abs(m00) + Math.abs(m11) + Math.abs(m22) +
        Math.abs(m01) + Math.abs(m10) + Math.abs(m02) +
        Math.abs(m20) + Math.abs(m12) + Math.abs(m21);
      if (mScale === 0) break;
      const zeroSkew: boolean = mx === 0 && my === 0 && mz === 0;
      if (flips < MAX_FLIPS) {
        const { values, axes } = readAxes(
          Float64Array.of(h00, h01, h02, 0, h11, h12, 0, 0, h22),
        );
        const r0DotS0: number = r0x * s00 + r0y * s01 + r0z * s02;
        const r1DotS1: number = r1x * s10 + r1y * s11 + r1z * s12;
        const r2DotS2: number = r2x * s20 + r2y * s21 + r2z * s22;
        let bestIdx: number = -1;
        let bestDelta: number = 0;
        let minVal: number = values[0];
        let minIdx: number = 0;
        if (values[1] < minVal) {
          minVal = values[1];
          minIdx = 1;
        }
        if (values[2] < minVal) {
          minVal = values[2];
          minIdx = 2;
        }
        for (let k: number = 0; k < 3; ++k) {
          if (!zeroSkew && k !== minIdx && values[k]! >= 0) continue;
          const ux: number = axes[k]!;
          const uy: number = axes[3 + k]!;
          const uz: number = axes[6 + k]!;
          const ur0: number = ux * r0x + uy * r0y + uz * r0z;
          const us0: number = ux * s00 + uy * s01 + uz * s02;
          const ur1: number = ux * r1x + uy * r1y + uz * r1z;
          const us1: number = ux * s10 + uy * s11 + uz * s12;
          const ur2: number = ux * r2x + uy * r2y + uz * r2z;
          const us2: number = ux * s20 + uy * s21 + uz * s22;
          // Exact 180 deg flip gain: Δtr = 2 * Σ ((u·r_k)(u·s_k) - r_k·s_k).
          const delta: number = 2 * (
            (ur0 * us0 - r0DotS0) +
            (ur1 * us1 - r1DotS1) +
            (ur2 * us2 - r2DotS2)
          );
          if (delta > bestDelta) {
            bestDelta = delta;
            bestIdx = k;
          }
        }
        const certified: boolean =
          bestIdx >= 0 &&
          (values[bestIdx]! < 0 || bestDelta > 64 * Number.EPSILON * mScale);
        if (certified) {
          ++flips;
          found = multiplyTurns(
            [axes[bestIdx]!, axes[3 + bestIdx]!, axes[6 + bestIdx]!, 0],
            found,
          );
          continue;
        }
      }
      // Positive semidefinite degenerate Hessian (e.g. collinear/planar shape) with zero skew is globally optimal.
      if (zeroSkew) break;
      const size: number = Math.abs(m00 + m11 + m22);
      if (size === 0) break;
      sx = mx / size;
      sy = my / size;
      sz = mz / size;
    }
    const stepSq: number = sx * sx + sy * sy + sz * sz;
    found = multiplyTurns(stepTurn(sx, sy, sz), found);
    if (usedNewton && stepSq <= NEWTON_STOP * NEWTON_STOP) break;
    if (!usedNewton && stepSq <= FITS * FITS) break;
  }
  return found;
}
