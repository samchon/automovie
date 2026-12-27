import type { IFaceModel } from "./IFaceModel";
import type { IProjection } from "./IProjection";

/**
 * Estimate each corrected chord in the same unit as its projection.
 *
 * A field stays `null` when the model abstains or a chord it reads was not
 * measured.
 */
export function correctFaceSpans(
  model: IFaceModel,
  projection: IProjection,
): Record<string, number | null> {
  const row: number[] = [];
  for (const [j, name] of model.inputs.entries()) {
    const span = projection.spans[name];
    if (span === undefined)
      return Object.fromEntries(model.axes.map((axis) => [axis, null]));
    row.push((span / projection.unit - model.mean[j]!) / model.scale[j]!);
  }
  return Object.fromEntries(model.weights.map((
    weights: readonly number[],
    i: number,
  ): [string, number | null] => {
    const axis: string = model.axes[i]!;
    if (!model.enabled[i]) return [axis, null];
    const missing: number = weights.reduce(
      (sum: number, w: number, j: number): number => sum + w * row[j]!,
      model.intercept[i]!,
    );
    // The lost fraction 1 - projected/spatial is in [0,1). Do not
    // extrapolate beyond the largest loss seen on the training meshes.
    if (missing < 0 || missing > model.maximum[i]!) return [axis, null];
    const span = projection.spans[axis];
    if (span === undefined || missing >= 1) return [axis, null];
    const value = span / (1 - missing);
    // Detects arithmetic overflow when dividing by the remaining visible
    // fraction, and a chord nobody measured.
    return [axis, value < Infinity ? value : null];
  }));
}
