import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import { measureRecoverySoftLoss } from "../least-squares/measureRecoverySoftLoss";
import { recoveryNorm } from "../least-squares/recoveryNorm";
import type { IPhotoFitEvaluation } from "./IPhotoFitEvaluation";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";
import type { IPhotoFitState } from "./IPhotoFitState";
import { listPhotoMeshEdges } from "./listPhotoMeshEdges";
import { measurePhotoOutline } from "./measurePhotoOutline";
import { projectPhotoSubject } from "./projectPhotoSubject";

/**
 * Compare one trial with every photo, length and prior.
 *
 * @param known Shapes that are already built for these values.
 * @returns Null where a point falls behind its camera or a shape is undefined.
 */
export function evaluatePhotoFit(
  problem: IPhotoFitProblem,
  state: IPhotoFitState,
  known?: readonly IPhotoSubjectModel.IShape[],
): IPhotoFitEvaluation | null {
  const { model, views, lengths, prior } = problem;
  const residuals: number[] = [];
  const weights: number[] = [];
  let cost: number = 0;
  function put(parts: readonly number[], outlier: number): void {
    const norm: number = recoveryNorm(parts);
    const loss: { cost: number; weight: number } = outlier === Infinity
      ? { cost: (norm * norm) / 2, weight: 1 }
      : measureRecoverySoftLoss(norm, outlier);
    cost += loss.cost;
    for (const part of parts) {
      residuals.push(part);
      weights.push(loss.weight);
    }
  }
  const shapes: IPhotoSubjectModel.IShape[] = [];
  for (const [index, view] of views.entries()) {
    const shape: IPhotoSubjectModel.IShape | null = known?.[index] ??
      model.evaluate(state.values, index);
    if (shape === null) return null;
    shapes.push(shape);
    const camera: IPhotoSubjectView.ICamera = state.cameras[index]!;
    for (const { name, pixel, deviationPx } of view.landmarks ?? []) {
      const landmark = shape.landmarks.get(name);
      if (!landmark) return null;
      const place: AutoMovieVector2Tuple | null = projectPhotoSubject(
        camera,
        landmark,
      );
      if (place === null) return null;
      put(
        [
          (place[0] - pixel[0]) / deviationPx,
          (place[1] - pixel[1]) / deviationPx,
        ],
        problem.outlier,
      );
    }
    if (view.outline) {
      const { surface } = shape;
      // A model may change its topology on the way, and such a shape has edges of its own.
      const gaps: number[] | null = surface
        ? measurePhotoOutline(
            camera,
            surface,
            problem.topologies.find(({ indices }): boolean => indices === surface.indices)?.edges ??
              listPhotoMeshEdges(surface.indices),
            view.outline.points,
          )
        : null;
      if (gaps === null) return null;
      for (const gap of gaps)
        put([gap / view.outline.deviationPx], problem.outlier);
    }
  }
  for (const { from, to, length, deviation } of lengths) {
    const a: readonly number[] | undefined = shapes[0]!.landmarks.get(from);
    const b: readonly number[] | undefined = shapes[0]!.landmarks.get(to);
    if (!a || !b) return null;
    put(
      [
        (AutoMovieGeometryMath.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) - length) / deviation,
      ],
      Infinity,
    );
  }
  for (const { row, right } of prior)
    put([row.reduce((sum: number, value: number, k: number): number => sum + value * state.values[k]!, 0) - right], Infinity);
  // Detect overflow accumulating the nonnegative residual losses.
  return cost >= 0 && cost < Infinity
    ? { cost, residuals, weights, shapes }
    : null;
}
