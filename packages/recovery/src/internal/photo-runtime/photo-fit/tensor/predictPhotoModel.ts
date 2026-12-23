import type { IPhotoFit } from "../IPhotoFit";
import { preparePhotoPredictor } from "./preparePhotoPredictor";

/**
 * Estimate body controls from the available silhouette widths.
 *
 * Null omits a level entirely. The views with readings must include a set the
 * model was tested with, and that set needs as many readings as there are
 * controls. Invalid rows or unrepresentable fits return null in their original
 * positions.
 */
export function predictPhotoModel(
  fit: IPhotoFit,
  inputs: (number | null)[][],
): Promise<(number[] | null)[]> {
  return preparePhotoPredictor(fit)(inputs);
}
