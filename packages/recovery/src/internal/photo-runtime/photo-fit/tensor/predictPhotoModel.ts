import type { IPhotoModel } from "./IPhotoModel";
import { preparePhotoPredictor } from "./preparePhotoPredictor";

/**
 * Estimate synthetic sliders from the available silhouette widths.
 *
 * Null omits a level entirely. Require at least one front observation per
 * requested control as a coverage floor, which cannot guarantee uniqueness.
 * A side view adds evidence but cannot replace the front. Invalid rows or
 * unrepresentable fits return null in their original positions.
 */
export function predictPhotoModel(
  model: IPhotoModel,
  inputs: (number | null)[][],
): Promise<(number[] | null)[]> {
  return preparePhotoPredictor(model)(inputs);
}
