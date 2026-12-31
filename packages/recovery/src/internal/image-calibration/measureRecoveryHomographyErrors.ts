import type { IAutoMovieRecoveryHomographyErrorsMeasurement } from "../contracts";

import { measureRecoveryHomographyError } from "./measureRecoveryHomographyError";

/**
 * Measure the RMS of forward and backward pixel transfer distances for
 * corresponding observations.
 */
export function measureRecoveryHomographyErrors(
  model: IAutoMovieRecoveryHomographyErrorsMeasurement.IModel,
  first: readonly (readonly [number, number])[],
  second: readonly (readonly [number, number])[],
): (number | null)[] {
  if (first.length !== second.length)
    throw new Error("camera-homography: paired transfer points required");
  return first.map(
    (point, at) => measureRecoveryHomographyError(model, point, second[at]!),
  );
}
