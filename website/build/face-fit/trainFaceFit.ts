import { correctFaceSpans, type IFaceModel } from "../../src/recovery/internal/face-fit/faceModel";
import { FACE_AXES, FACE_INPUTS } from "../../src/recovery/internal/face-fit/faceProjection";
import { solveWeights } from "../../src/recovery/internal/photo-fit/tensor/predictPhotoModel";
import { fitProjectionStatistics } from "../../src/recovery/internal/photo-fit/tensor/trainPhotoModel";
import type { IFaceSample } from "./sampleFace";

/** Score in millimetres, charging uncorrected error whenever the model abstains. */
export function evaluateFaceFit(model: IFaceModel, samples: IFaceSample[]) {
  const projected = FACE_AXES.map(() => 0);
  const fitted = FACE_AXES.map(() => 0);
  const average = FACE_AXES.map(() => 0);
  const applied = FACE_AXES.map(() => 0);
  for (const { projection, lengths } of samples) {
    const estimates = correctFaceSpans(model, projection);
    for (const [i, actual] of lengths.entries()) {
      const raw = projection.spans[i];
      projected[i] += Math.abs(actual - raw);
      fitted[i] += Math.abs(actual - (estimates[i] ?? raw));
      average[i] += Math.abs(actual - raw / (1 - model.intercept[i]));
      if (estimates[i] !== null) ++applied[i];
    }
  }
  const mm = (total: number): number => 1000 * total / samples.length;
  return {
    count: samples.length, applied, projected: projected.map(mm),
    average: average.map(mm), fitted: fitted.map(mm),
  };
}

/**
 * Learn fractional foreshortening 1 - projected / spatial. Uniform scaling
 * cancels from the label and every feature. Select axes on the first half
 * of the validation block and report the other half and corners separately.
 */
export async function trainFaceFit(training: IFaceSample[], validation: IFaceSample[], boundary: IFaceSample[]) {
  if (validation.length < 2 || boundary.length === 0)
    throw new Error("Reserve separate calibration, evaluation and boundary faces.");
  const labels = training.map(({ projection, lengths }) =>
    lengths.map((length, i) => 1 - projection.spans[i] / length));
  const stats = await fitProjectionStatistics(training.map(s => s.projection.inputs), labels,
    FACE_INPUTS.length, FACE_AXES.length);
  const weights = solveWeights(stats, FACE_INPUTS.map((_, i) => i));
  if (!weights) throw new Error("Singular facial regression.");
  const model: IFaceModel = {
    mean: stats.mean, scale: stats.scale, intercept: stats.intercept, weights,
    maximum: FACE_AXES.map((_, i) => labels.reduce((x, row) => Math.max(x, row[i]), 0)),
    enabled: FACE_AXES.map(() => true),
  };
  const split = Math.floor(validation.length / 2);
  const calibration = evaluateFaceFit(model, validation.slice(0, split));
  model.enabled = calibration.fitted.map((error, i) =>
    error < calibration.projected[i] && error < calibration.average[i]);
  const heldOut = evaluateFaceFit(model, validation.slice(split));
  const stress = evaluateFaceFit(model, boundary);
  return {
    inputs: FACE_INPUTS, axes: FACE_AXES, model,
    report: { training: training.length, calibration, heldOut, stress },
  };
}
