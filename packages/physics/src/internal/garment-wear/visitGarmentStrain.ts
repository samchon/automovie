import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

import type { prepareGarmentPanels } from "./prepareGarmentPanels";

/**
 * Resolve the placement gradient in the panel's orthonormal yarn basis.
 * As in Müller et al., Strain Based Dynamics (2014), form C = FᵀF with
 * F = Ds Dm⁻¹. The largest singular value bounds every directional stretch.
 * The area ratio divided by that value gives the smaller singular value.
 * Return false for a missing yarn basis, an invalid chart or a collapsed
 * face. Discard any earlier observations in that case.
 */
export function visitGarmentStrain(
  topology: IAutoMovieGarmentTopology,
  cuts: ReturnType<typeof prepareGarmentPanels>,
  p: ArrayLike<number>,
  visit: (
    face: number, principal: number, area: number, shear: number,
    warp: number, weft: number, coupling: number, positiveBias: number, negativeBias: number,
  ) => void,
): boolean {
  const { indices, flat, panels, particles } = topology;
  for (const panel of cuts.values()) if (!panel.direction) return false;
  const alongYarn: Float64Array = new Float64Array(3);
  const acrossYarn: Float64Array = new Float64Array(3);
  for (let i: number = 0; i < indices.length; i += 3) {
    const j0: number = indices[i]!;
    const j1: number = indices[i + 1]!;
    const j2: number = indices[i + 2]!;
    const i0: number = particles[j0]!;
    const i1: number = particles[j1]!;
    const i2: number = particles[j2]!;
    const grain = cuts.get(panels[j0]!)?.direction;
    if (!grain) return false;
    const { x: gx, y: gy } = grain;
    const a = flat[j0]!;
    const b = flat[j1]!;
    const c = flat[j2]!;
    const x: number = b.x - a.x;
    const y: number = b.y - a.y;
    const u: number = c.x - a.x;
    const v: number = c.y - a.y;
    const positive = x * v;
    const negative = y * u;
    // Detect overflow of the chart products before subtracting them.
    if (
      AutoMovieGeometryMath.overflowsBinary64(positive) ||
      AutoMovieGeometryMath.overflowsBinary64(negative)
    )
      return false;
    const det: number = positive - negative;
    if (det <= 0 || det === Infinity) return false;
    let uu: number = 0;
    let uv: number = 0;
    let vv: number = 0;
    let plus: number = 0;
    let minus: number = 0;
    for (let j: number = 0; j < 3; ++j) {
      const along: number = p[3 * i1 + j]! - p[3 * i0 + j]!;
      const across: number = p[3 * i2 + j]! - p[3 * i0 + j]!;
      const dx: number = (along * v - across * y) / det;
      const dy: number = (across * x - along * u) / det;
      const warp: number = dx * gx + dy * gy;
      const weft: number = dy * gx - dx * gy;
      alongYarn[j] = warp;
      acrossYarn[j] = weft;
      uu += warp * warp;
      uv += warp * weft;
      vv += weft * weft;
      // Apply F to the two bias directions before squaring to avoid
      // cancellation in the shorter direction under large shear.
      const sum: number = warp + weft;
      const difference: number = warp - weft;
      plus += sum * sum;
      minus += difference * difference;
    }
    // Detect overflow of the squared lengths before taking their difference.
    if (uu + vv === Infinity) return false;
    const principal: number = Math.sqrt(
      (uu + vv + AutoMovieGeometryMath.hypot(uu - vv, 2 * uv)) / 2,
    );
    // Detect overflow of the sum used for the major stretch.
    if (principal === Infinity) return false;
    const face: number = i / 3;
    const warp: number = Math.sqrt(uu);
    const weft: number = Math.sqrt(vv);
    // The Gram determinant loses the smaller stretch as the yarns align.
    const area: number = AutoMovieGeometryMath.hypot(
      alongYarn[1]! * acrossYarn[2]! - alongYarn[2]! * acrossYarn[1]!,
      alongYarn[2]! * acrossYarn[0]! - alongYarn[0]! * acrossYarn[2]!,
      alongYarn[0]! * acrossYarn[1]! - alongYarn[1]! * acrossYarn[0]!,
    );
    // Detect overflow of the deformed area before using its ratio.
    if (area === 0 || area === Infinity) return false;
    visit(
      face,
      principal,
      area,
      AutoMovieGeometryMath.atan2(uv, area),
      warp,
      weft,
      uv,
      Math.sqrt(plus / 2),
      Math.sqrt(minus / 2),
    );
  }
  return indices.length > 0;
}
