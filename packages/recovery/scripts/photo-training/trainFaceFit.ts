import { FACE_FIT_VERSION } from "../../src/internal/photo-runtime/face-fit/FACE_FIT_VERSION";
import type { IFaceCoefficients } from "../../src/internal/photo-runtime/face-fit/IFaceCoefficients";
import type { IPhotoModel } from "../../src/internal/photo-runtime/photo-fit/tensor/IPhotoModel";
import { fitProjectionStatistics } from "../../src/internal/photo-runtime/photo-fit/tensor/fitProjectionStatistics";
import { solveWeights } from "../../src/internal/photo-runtime/photo-fit/tensor/solveWeights";
import type { IFaceSample } from "./IFaceSample";
import type { IFaceScore } from "./IFaceScore";
import type { IFaceTrained } from "./IFaceTrained";
import type { IFaceTraining } from "./IFaceTraining";
import { evaluateFaceFit } from "./evaluateFaceFit";

/**
 * Learn fractional foreshortening 1 - projected / spatial. Uniform scaling
 * cancels from the label and every feature. Select axes on the first half
 * of the validation block and report the other half and corners separately.
 */
export async function trainFaceFit(
  training: IFaceSample[],
  validation: IFaceSample[],
  boundary: IFaceSample[],
  { inputs, axes, penalty }: IFaceTraining,
): Promise<IFaceTrained> {
  if (validation.length < 2 || boundary.length === 0)
    throw new Error("Reserve separate calibration, evaluation and boundary faces.");
  const labels: number[][] = training.map(
    ({ projection, lengths }: IFaceSample): number[] =>
      axes.map(
        (axis: string): number => 1 - projection.spans[axis]! / lengths[axis]!,
      ),
  );
  const stats: IPhotoModel = await fitProjectionStatistics(
    training.map(({ projection }: IFaceSample): number[] =>
      inputs.map(
        (name: string): number => projection.spans[name]! / projection.unit,
      ),
    ),
    labels,
  );
  const weights: number[][] | null = solveWeights(
    stats,
    inputs.map((_: string, i: number): number => i),
    penalty,
  );
  if (!weights) throw new Error("Singular facial regression.");
  const trial: IFaceCoefficients = {
    mean: stats.mean,
    scale: stats.scale,
    intercept: stats.intercept,
    weights,
    maximum: axes.map((_: string, i: number): number =>
      labels.reduce(
        (x: number, row: number[]): number => Math.max(x, row[i]!),
        0,
      ),
    ),
    enabled: axes.map((): boolean => true),
  };
  const split: number = Math.floor(validation.length / 2);
  const calibration: IFaceScore = evaluateFaceFit(
    { inputs, axes, ...trial },
    validation.slice(0, split),
  );
  const model: IFaceCoefficients = {
    ...trial,
    enabled: calibration.fitted.map((error: number, i: number): boolean =>
      error < calibration.projected[i]! && error < calibration.average[i]!),
  };
  const heldOut: IFaceScore = evaluateFaceFit(
    { inputs, axes, ...model },
    validation.slice(split),
  );
  const stress: IFaceScore = evaluateFaceFit(
    { inputs, axes, ...model },
    boundary,
  );
  return {
    version: FACE_FIT_VERSION,
    inputs,
    axes,
    model,
    report: { training: training.length, calibration, heldOut, stress },
  };
}
