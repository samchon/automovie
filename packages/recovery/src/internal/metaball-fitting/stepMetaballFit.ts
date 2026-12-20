import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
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
  const matrix: number[][] = right.map((_, i) =>
    right.map((_, j) => i === j ? damping : 0),
  );
  function accumulate(r: number, weight: number, jacobian: number[]): void {
    const robust: number = weight / (1 + r * r);
    for (const [i, row] of matrix.entries()) {
      const w: number = jacobian[i]! * robust;
      right[i] = right[i]! - w * r;
      for (let j: number = 0; j < 4; ++j) row[j] = row[j]! + w * jacobian[j]!;
    }
  }
  const inverse: number = 1 / ball.radius;
  for (const [i, probe] of samples.entries()) {
    for (let k: number = 0; k < 3; ++k) {
      const residual: number = evaluation.values[6 * i + k]!;
      if (k !== 0 && residual === 0) continue;
      const point: Point = k === 0
        ? probe.centroid
        : k === 1
          ? probe.inside
          : probe.outside;
      const u: Point = V.scale(V.sub(point, ball.center), inverse);
      const squared: number = V.dot(u, u);
      const q: number = 1 - squared;
      if (q <= 0) continue;
      // D = w q³, q = 1 - u.u. Its four derivatives are 6w q² (u, u.u).
      const factor: number = 6 * ball.strength * q * q;
      const terms: number[] = [...u, squared];
      accumulate(
        residual,
        probe.weight,
        terms.map((t) => factor * t),
      );
      if (k !== 0) continue;
      const { normal, gradient } = evaluation.surfaces[i]!;
      if (normal === null) continue;
      // Differentiate -grad D = 6w q² u / radius, then project onto
      // the tangent plane of the normalized total negative gradient.
      const scale: number = probe.alignment * inverse / V.norm(gradient);
      const columns: Point[] = terms.map((t, j): Point => {
        const delta: Point = V.scale(
          u,
          24 * ball.strength * q * t - (j === 3 ? 2 * factor : 0),
        );
        if (j < 3) delta[j] = delta[j]! - factor;
        return V.scale(
          V.sub(delta, V.scale(normal, V.dot(delta, normal))),
          scale,
        );
      });
      for (let d: number = 0; d < 3; ++d)
        accumulate(evaluation.values[6 * i + 3 + d]!, probe.weight, columns.map((
          col,
        ) => col[d]!));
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
      ball.center[0] + ball.radius * step[0]!,
      ball.center[1] + ball.radius * step[1]!,
      ball.center[2] + ball.radius * step[2]!,
    ],
    radius: ball.radius * (1 + step[3]!),
  };
}
