import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMetaball,
  AutoMovieVector3Tuple as Point,
} from "@automovie/interface";

import type { IMetaballEvaluation } from "./IMetaballEvaluation";
import type { IMetaballProbe } from "./IMetaballProbe";

/**
 * One four-parameter Levenberg-Marquardt block (Marquardt, 1963).
 * Cauchy loss log(1+r²) downweights errors larger than one isovalue.
 * The block coordinates are centre and radius increments divided by radius.
 */
export function stepMetaballFit(
  ball: IAutoMovieMetaball.IBall,
  samples: IMetaballProbe[],
  evaluation: IMetaballEvaluation,
  damping: number,
): IAutoMovieMetaball.IBall | null {
  const right: number[] = [0, 0, 0, 0];
  const r0: number[] = [damping, 0, 0, 0];
  const r1: number[] = [0, damping, 0, 0];
  const r2: number[] = [0, 0, damping, 0];
  const r3: number[] = [0, 0, 0, damping];
  const matrix: number[][] = [r0, r1, r2, r3];
  function accumulate(
    r: number,
    weight: number,
    j0: number,
    j1: number,
    j2: number,
    j3: number,
  ): void {
    const robust: number = weight / (1 + r * r);
    const w0: number = j0 * robust;
    right[0] = right[0]! - w0 * r;
    r0[0] = r0[0]! + w0 * j0;
    r0[1] = r0[1]! + w0 * j1;
    r0[2] = r0[2]! + w0 * j2;
    r0[3] = r0[3]! + w0 * j3;
    const w1: number = j1 * robust;
    right[1] = right[1]! - w1 * r;
    r1[0] = r1[0]! + w1 * j0;
    r1[1] = r1[1]! + w1 * j1;
    r1[2] = r1[2]! + w1 * j2;
    r1[3] = r1[3]! + w1 * j3;
    const w2: number = j2 * robust;
    right[2] = right[2]! - w2 * r;
    r2[0] = r2[0]! + w2 * j0;
    r2[1] = r2[1]! + w2 * j1;
    r2[2] = r2[2]! + w2 * j2;
    r2[3] = r2[3]! + w2 * j3;
    const w3: number = j3 * robust;
    right[3] = right[3]! - w3 * r;
    r3[0] = r3[0]! + w3 * j0;
    r3[1] = r3[1]! + w3 * j1;
    r3[2] = r3[2]! + w3 * j2;
    r3[3] = r3[3]! + w3 * j3;
  }
  const cx: number = ball.center[0];
  const cy: number = ball.center[1];
  const cz: number = ball.center[2];
  const strength: number = ball.strength;
  const inverse: number = 1 / ball.radius;
  const evalValues: number[] = evaluation.values;
  const evalSurfaces = evaluation.surfaces;
  for (let i: number = 0; i < samples.length; ++i) {
    const probe: IMetaballProbe = samples[i]!;
    const pWeight: number = probe.weight;
    const base: number = 6 * i;
    for (let k: number = 0; k < 3; ++k) {
      const residual: number = evalValues[base + k]!;
      if (k !== 0 && residual === 0) continue;
      const point: Point =
        k === 0 ? probe.centroid : k === 1 ? probe.inside : probe.outside;
      const ux: number = (point[0] - cx) * inverse;
      const uy: number = (point[1] - cy) * inverse;
      const uz: number = (point[2] - cz) * inverse;
      const squared: number = ux * ux + uy * uy + uz * uz;
      const q: number = 1 - squared;
      if (q <= 0) continue;
      // D = w q³, q = 1 - u.u. Its four derivatives are 6w q² (u, u.u).
      const factor: number = 6 * strength * q * q;
      accumulate(
        residual,
        pWeight,
        factor * ux,
        factor * uy,
        factor * uz,
        factor * squared,
      );
      if (k !== 0) continue;
      const { normal, gradient } = evalSurfaces[i]!;
      if (normal === null) continue;
      // Differentiate -grad D = 6w q² u / radius, then project onto
      // the tangent plane of the normalized total negative gradient.
      const gNorm: number = Math.hypot(gradient[0], gradient[1], gradient[2]);
      const scale: number = (probe.alignment * inverse) / gNorm;
      const nx: number = normal[0];
      const ny: number = normal[1];
      const nz: number = normal[2];
      const c24: number = 24 * strength * q;
      // Column 0 (t = ux, subtract factor on component 0)
      let s: number = c24 * ux;
      let d0x: number = ux * s - factor;
      let d0y: number = uy * s;
      let d0z: number = uz * s;
      let dot: number = d0x * nx + d0y * ny + d0z * nz;
      const c00: number = (d0x - nx * dot) * scale;
      const c10: number = (d0y - ny * dot) * scale;
      const c20: number = (d0z - nz * dot) * scale;
      // Column 1 (t = uy, subtract factor on component 1)
      s = c24 * uy;
      d0x = ux * s;
      d0y = uy * s - factor;
      d0z = uz * s;
      dot = d0x * nx + d0y * ny + d0z * nz;
      const c01: number = (d0x - nx * dot) * scale;
      const c11: number = (d0y - ny * dot) * scale;
      const c21: number = (d0z - nz * dot) * scale;
      // Column 2 (t = uz, subtract factor on component 2)
      s = c24 * uz;
      d0x = ux * s;
      d0y = uy * s;
      d0z = uz * s - factor;
      dot = d0x * nx + d0y * ny + d0z * nz;
      const c02: number = (d0x - nx * dot) * scale;
      const c12: number = (d0y - ny * dot) * scale;
      const c22: number = (d0z - nz * dot) * scale;
      // Column 3 (t = squared, subtract 2 * factor from s)
      s = c24 * squared - 2 * factor;
      d0x = ux * s;
      d0y = uy * s;
      d0z = uz * s;
      dot = d0x * nx + d0y * ny + d0z * nz;
      const c03: number = (d0x - nx * dot) * scale;
      const c13: number = (d0y - ny * dot) * scale;
      const c23: number = (d0z - nz * dot) * scale;
      accumulate(evalValues[base + 3]!, pWeight, c00, c01, c02, c03);
      accumulate(evalValues[base + 4]!, pWeight, c10, c11, c12, c13);
      accumulate(evalValues[base + 5]!, pWeight, c20, c21, c22, c23);
    }
  }
  const step: number[] | null = AutoMovieGeometryMath.solveLinearSystem(
    matrix,
    right,
  );
  if (step === null) return null;
  return {
    ...ball,
    center: [
      cx + ball.radius * step[0]!,
      cy + ball.radius * step[1]!,
      cz + ball.radius * step[2]!,
    ],
    radius: ball.radius * (1 + step[3]!),
  };
}
