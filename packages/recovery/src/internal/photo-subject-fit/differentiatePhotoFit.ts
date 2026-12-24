import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import type { IPhotoFitEvaluation } from "./IPhotoFitEvaluation";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";
import type { IPhotoFitState } from "./IPhotoFitState";
import { evaluatePhotoFit } from "./evaluatePhotoFit";
import { listPhotoCameraMoves } from "./listPhotoCameraMoves";

/**
 * Differentiate every residual by every unknown: the parameters in their steps,
 * then the free values of each camera.
 *
 * Central differences over the cube root of the rounding, where truncation and
 * rounding are equal. A side beyond a limit or without a shape is replaced by
 * the trial itself.
 */
export function differentiatePhotoFit(
  problem: IPhotoFitProblem,
  state: IPhotoFitState,
  evaluation: IPhotoFitEvaluation,
): number[][] {
  const { parameters } = problem.model;
  const h: number = Math.cbrt(Number.EPSILON);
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
    return evaluation.residuals.map((_: number, i: number): number =>
      span > 0 ? (high.residuals[i]! - low.residuals[i]!) / span : 0,
    );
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
  for (const [view, camera] of state.cameras.entries())
    for (const { size, apply } of listPhotoCameraMoves(camera))
      columns.push(slope((side: number) => {
        const cameras: IPhotoSubjectView.ICamera[] = [...state.cameras];
        cameras[view] = apply(camera, side * h * size);
        return { at: side * h * size, state: { ...state, cameras }, shapes: evaluation.shapes };
      }));
  return columns;
}
