import { FACE_FIT_VERSION } from "../photo-runtime/face-fit/FACE_FIT_VERSION";
import type { IFaceModel } from "../photo-runtime/face-fit/faceModel";
import {
  FACE_AXES,
  FACE_INPUTS,
} from "../photo-runtime/face-fit/faceProjection";
import { fitProjectionStatistics } from "../photo-runtime/photo-fit/tensor/fitProjectionStatistics";
import { solveWeights } from "../photo-runtime/photo-fit/tensor/solveWeights";
import type { IFaceSample } from "./IFaceSample";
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
) {
  if (validation.length < 2 || boundary.length === 0)
    throw new Error("Reserve separate calibration, evaluation and boundary faces.");
  const labels = training.map(({ projection, lengths }) =>
    lengths.map((length, i) => 1 - projection.spans[i] / length),
  );
  const stats = await fitProjectionStatistics(
    training.map((s) => s.projection.inputs),
    labels,
    FACE_INPUTS.length,
    FACE_AXES.length,
  );
  const weights = solveWeights(
    stats,
    FACE_INPUTS.map((_, i) => i),
  );
  if (!weights) throw new Error("Singular facial regression.");
  const trial: IFaceModel = {
    mean: stats.mean,
    scale: stats.scale,
    intercept: stats.intercept,
    weights,
    maximum: FACE_AXES.map((_, i) =>
      labels.reduce((x, row) => Math.max(x, row[i]), 0),
    ),
    enabled: FACE_AXES.map(() => true),
  };
  const split = Math.floor(validation.length / 2);
  const calibration = evaluateFaceFit(trial, validation.slice(0, split));
  const model: IFaceModel = {
    ...trial,
    enabled: calibration.fitted.map((error, i) =>
      error < calibration.projected[i] && error < calibration.average[i]),
  };
  const heldOut = evaluateFaceFit(model, validation.slice(split));
  const stress = evaluateFaceFit(model, boundary);
  return {
    version: FACE_FIT_VERSION,
    inputs: FACE_INPUTS,
    axes: FACE_AXES,
    model,
    report: { training: training.length, calibration, heldOut, stress },
  };
}
