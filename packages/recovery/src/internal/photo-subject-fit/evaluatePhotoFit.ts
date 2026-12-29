import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import { measureRecoverySoftLoss } from "../least-squares/measureRecoverySoftLoss";
import type { IPhotoFitEvaluation } from "./IPhotoFitEvaluation";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";
import type { IPhotoFitState } from "./IPhotoFitState";
import { listPhotoMeshEdges } from "./listPhotoMeshEdges";
import { measurePhotoOutline } from "./measurePhotoOutline";
import { projectPhotoSubject } from "./projectPhotoSubject";

/**
 * Compare one trial with every photo, length and prior.
 *
 * Views that declare the same `knot` reuse one shape evaluation per trial. When
 * `cannotAccept` is supplied and the partial nonnegative loss already proves
 * the trial cannot be accepted, remaining views are deferred into `isDefined`
 * so the solver only checks them if a later short-step termination depends on
 * whether the rejected trial was defined.
 *
 * @param known Shapes that are already built for these values.
 * @returns Null where a point falls behind its camera or a shape is undefined.
 */
export function evaluatePhotoFit(
  problem: IPhotoFitProblem,
  state: IPhotoFitState,
  known?: readonly IPhotoSubjectModel.IShape[],
): IPhotoFitEvaluation | null;
export function evaluatePhotoFit(
  problem: IPhotoFitProblem,
  state: IPhotoFitState,
  known: readonly IPhotoSubjectModel.IShape[] | undefined,
  cannotAccept: (partialCost: number) => boolean,
):
  | IPhotoFitEvaluation
  | { readonly rejected: true; readonly isDefined: () => boolean }
  | null;
export function evaluatePhotoFit(
  problem: IPhotoFitProblem,
  state: IPhotoFitState,
  known?: readonly IPhotoSubjectModel.IShape[],
  cannotAccept?: (partialCost: number) => boolean,
):
  | IPhotoFitEvaluation
  | { readonly rejected: true; readonly isDefined: () => boolean }
  | null {
  const { model, views, lengths, prior } = problem;
  const residuals: number[] = [];
  const weights: number[] = [];
  let cost: number = 0;
  function put(parts: readonly number[], outlier: number): void {
    const norm: number = AutoMovieGeometryMath.norm(parts);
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
  const byKnot: Map<number | string, IPhotoSubjectModel.IShape> = new Map();
  function resolveShape(
    index: number,
    view: IPhotoSubjectView,
  ): IPhotoSubjectModel.IShape | null {
    const cached: IPhotoSubjectModel.IShape | undefined =
      known?.[index] ??
      (view.knot !== undefined ? byKnot.get(view.knot) : undefined);
    if (cached !== undefined) return cached;
    const built: IPhotoSubjectModel.IShape | null = model.evaluate(
      state.values,
      index,
    );
    if (built === null) return null;
    if (view.knot !== undefined) byKnot.set(view.knot, built);
    return built;
  }
  function scoreView(index: number, view: IPhotoSubjectView): boolean {
    const shape: IPhotoSubjectModel.IShape | null = resolveShape(index, view);
    if (shape === null) return false;
    shapes.push(shape);
    const camera: IPhotoSubjectView.ICamera = state.cameras[index]!;
    for (const { name, pixel, deviationPx } of view.landmarks ?? []) {
      const landmark = shape.landmarks.get(name);
      if (!landmark) return false;
      const place: AutoMovieVector2Tuple | null = projectPhotoSubject(
        camera,
        landmark,
      );
      if (place === null) return false;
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
            problem.topologies.get(surface.indices) ??
              listPhotoMeshEdges(surface.indices),
            view.outline.points,
          )
        : null;
      if (gaps === null) return false;
      for (const gap of gaps)
        put([gap / view.outline.deviationPx], problem.outlier);
    }
    return true;
  }
  function scoreTail(): boolean {
    for (const { from, to, length, deviation } of lengths) {
      const a: readonly number[] | undefined = shapes[0]!.landmarks.get(from);
      const b: readonly number[] | undefined = shapes[0]!.landmarks.get(to);
      if (!a || !b) return false;
      put(
        [
          (AutoMovieGeometryMath.hypot(
            a[0]! - b[0]!,
            a[1]! - b[1]!,
            a[2]! - b[2]!,
          ) -
            length) /
            deviation,
        ],
        Infinity,
      );
    }
    for (const { row, right } of prior)
      put(
        [
          row.reduce(
            (sum: number, value: number, k: number): number =>
              sum + value * state.values[k]!,
            0,
          ) - right,
        ],
        Infinity,
      );
    // Detect overflow accumulating the nonnegative residual losses.
    return cost >= 0 && cost < Infinity;
  }
  for (const [index, view] of views.entries()) {
    if (!scoreView(index, view)) return null;
    if (cannotAccept !== undefined && cannotAccept(cost)) {
      let resolved: boolean | null = null;
      return {
        rejected: true,
        isDefined: (): boolean => {
          if (resolved !== null) return resolved;
          for (let i: number = index + 1; i < views.length; ++i)
            if (!scoreView(i, views[i]!)) {
              resolved = false;
              return false;
            }
          resolved = scoreTail();
          return resolved;
        },
      };
    }
  }
  return scoreTail() ? { cost, residuals, weights, shapes } : null;
}
