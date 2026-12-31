import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import type { IPhotoFitEvaluation } from "./IPhotoFitEvaluation";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";
import type { IPhotoFitState } from "./IPhotoFitState";
import { evaluatePhotoFit } from "./evaluatePhotoFit";
import { evaluatePhotoViewResiduals } from "./evaluatePhotoViewResiduals";
import { listPhotoCameraMoves } from "./listPhotoCameraMoves";

/**
 * Differentiate every residual by every unknown: the parameters in their steps,
 * then the free values of each camera.
 *
 * Central differences over the cube root of the rounding, where truncation and
 * rounding are equal. A side beyond a limit or without a shape is replaced by
 * the trial itself. Camera columns evaluate only the perturbed view's residual
 * slice because every other view, length and prior residual is unchanged.
 */
export function differentiatePhotoFit(
  problem: IPhotoFitProblem,
  state: IPhotoFitState,
  evaluation: IPhotoFitEvaluation,
  unresolvedCameras: number[],
): number[][] {
  const { parameters } = problem.model;
  const h: number = AutoMovieGeometryMath.pow(Number.EPSILON, 1 / 3);
  const totalResiduals: number = evaluation.residuals.length;
  function slope(
    probe: (
      side: number,
    ) => { readonly at: number; readonly state: IPhotoFitState; readonly shapes?: readonly IPhotoSubjectModel.IShape[] },
  ): number[] {
    const [low, high] = [-1, 1].map(
      (side: number): { at: number; residuals: readonly number[] } => {
        const { at, state: moved, shapes } = probe(side);
        const found: IPhotoFitEvaluation | null = at === 0
          ? evaluation
          : evaluatePhotoFit(problem, moved, shapes);
        return found === null
          ? { at: 0, residuals: evaluation.residuals }
          : { at, residuals: found.residuals };
      },
    ) as [{ at: number; residuals: readonly number[] }, { at: number; residuals: readonly number[] }];
    const span: number = high.at - low.at;
    const out: number[] = new Array<number>(totalResiduals);
    for (let i: number = 0; i < totalResiduals; i++)
      out[i] = span > 0 ? (high.residuals[i]! - low.residuals[i]!) / span : 0;
    return out;
  }
  const columns: number[][] = parameters.map(
    (
      { step, minimum = -Infinity, maximum = Infinity }: IPhotoSubjectModel.IParameter,
      j: number,
    ): number[] => {
      const value: number = state.values[j]!;
      const reach: number = h * Math.max(step, Math.abs(value));
      return slope((side: number) => {
        const moved: number = Math.min(
          maximum,
          Math.max(minimum, value + side * reach),
        );
        const values: number[] = [...state.values];
        values[j] = moved;
        return { at: (moved - value) / step, state: { ...state, values } };
      });
    },
  );
  // Precompute residual offsets per view so camera perturbations evaluate only their own slice (O(V) vs O(V^2)).
  const viewOffsets: number[] = new Array<number>(problem.views.length);
  const viewLengths: number[] = new Array<number>(problem.views.length);
  let cursor: number = 0;
  for (let v: number = 0; v < problem.views.length; v++) {
    const view: IPhotoSubjectView = problem.views[v]!;
    const len: number =
      (view.landmarks?.length ?? 0) * 2 + (view.outline?.points.length ?? 0);
    viewOffsets[v] = cursor;
    viewLengths[v] = len;
    cursor += len;
  }
  for (let view: number = 0; view < state.cameras.length; view++) {
    const camera: IPhotoSubjectView.ICamera = state.cameras[view]!;
    const shape: IPhotoSubjectModel.IShape = evaluation.shapes[view]!;
    const offset: number = viewOffsets[view]!;
    const sliceLen: number = viewLengths[view]!;
    const baseSlice: readonly number[] = evaluation.residuals.slice(
      offset,
      offset + sliceLen,
    );
    for (const { size, apply } of listPhotoCameraMoves(camera)) {
      const delta: number = h * size;
      const lowRes: readonly number[] | null =
        delta === 0
          ? baseSlice
          : evaluatePhotoViewResiduals(
              problem,
              view,
              apply(camera, -delta),
              shape,
            );
      const highRes: readonly number[] | null =
        delta === 0
          ? baseSlice
          : evaluatePhotoViewResiduals(
              problem,
              view,
              apply(camera, delta),
              shape,
            );
      if (lowRes === null && highRes === null && unresolvedCameras.at(-1) !== view)
        unresolvedCameras.push(view);
      const lowAt: number = lowRes === null ? 0 : -delta;
      const highAt: number = highRes === null ? 0 : delta;
      const lowVals: readonly number[] = lowRes ?? baseSlice;
      const highVals: readonly number[] = highRes ?? baseSlice;
      const span: number = highAt - lowAt;
      const col: number[] = new Array<number>(totalResiduals).fill(0);
      if (span > 0)
        for (let r: number = 0; r < sliceLen; r++)
          col[offset + r] = (highVals[r]! - lowVals[r]!) / span;
      columns.push(col);
    }
  }
  return columns;
}
