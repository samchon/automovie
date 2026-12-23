import type { IFaceModel } from "./IFaceModel";
import type { IProjection } from "./IProjection";

/** Estimate a length in the same units as its projected chord. */
export function correctFaceSpans(
  model: IFaceModel,
  projection: IProjection,
): (number | null)[] {
  const row = projection.inputs.map(
    (value, j) => (value - model.mean[j]) / model.scale[j],
  );
  return model.weights.map((weights, i) => {
    if (!model.enabled[i]) return null;
    const missing = weights.reduce((sum, w, j) => sum + w * row[j], model.intercept[i]);
    // The lost fraction 1 - projected/spatial is in [0,1). Do not
    // extrapolate beyond the largest loss seen on the training meshes.
    if (missing < 0 || missing > model.maximum[i]) return null;
    const value = projection.spans[i] / (1 - missing);
    // Detects arithmetic overflow when dividing by the remaining visible fraction.
    return value < Infinity ? value : null;
  });
}
