import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoInput,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieResult,
} from "@automovie/interface";

import { measureRecoveryHumanPhoto } from "../internal/human-photo/measureRecoveryHumanPhoto";

/** Editable human body measures read from front and side photos. */
export namespace AutoMovieRecoveryHumanPhoto {
  /**
   * Reads landmark heights, the inseam, and silhouette breadths and depths
   * from marked photos, each photo at its own scale.
   *
   * A photo's scale is its reference's, else the stature over its own
   * vertex-to-floor span. The stature is the supplied one, else the mean that
   * referenced photos measure. Without either, measures come back only as
   * ratios to stature. Each photo reads as an orthographic projection, so the
   * person should stand far from a level camera.
   *
   * Put `anatomy` in `IAutoMovieHumanBodyParameters.anatomy`; the Human
   * resolver derives every field `defaulted` names, girths included, since a
   * silhouette's width does not determine them.
   *
   * @param input Marked photos and the stature when known.
   * @returns The measurement, or `null` with admission errors. First come a
   * stature that is not finite and positive, then each photo's refusals in
   * photo order: a reference length or pixel count that is not finite and
   * positive, a coordinate that is not finite, a level on or below its floor,
   * a landmark on or above its vertex, a crotch on or below its outer ankle
   * point, a width's right edge on or left of its left edge, or a measure
   * marked twice; then a reference scale or pixel length the arithmetic
   * cannot represent. Only when none occur are stature readings, stature
   * scales, readings and ratios checked, in that order, for overflow to
   * infinity or underflow to zero.
   */
  export function measure(
    input: IAutoMovieRecoveryHumanPhotoInput,
  ): IAutoMovieResult<
    IAutoMovieRecoveryHumanPhotoMeasurement,
    IAutoMovieRecoveryError.IAdmission,
    null
  > {
    return measureRecoveryHumanPhoto(input);
  }
}
