import {
  correctFaceSpans,
  type IFaceModel,
} from "../photo-runtime/face-fit/faceModel";
import { FACE_AXES } from "../photo-runtime/face-fit/faceProjection";
import type { IFaceSample } from "./IFaceSample";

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
    count: samples.length,
    applied,
    projected: projected.map(mm),
    average: average.map(mm),
    fitted: fitted.map(mm),
  };
}
