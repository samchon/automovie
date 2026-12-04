import type {
  IAutoMovieEllipticLoft,
  IAutoMovieRecoveryImageProfilesFitting,
  IAutoMovieRecoveryScalarProfilesFitting,
} from "@automovie/interface";
import { fitRecoveryScalarProfiles } from "./fitRecoveryScalarProfiles";

/**
 * Fits aligned-ellipse centres and radii in a common cubic spline space.
 *
 * The millimetre samples contain the two radii followed by the two centres.
 * Their first and last stations bound the common chart. The span count is a
 * positive safe integer and the minimum QR diagonal ratio lies in (0, 1). The
 * returned controls use metres. Invalid input, unsupported fit rank or
 * nonpositive fitted radius controls throw.
 */
export function fitRecoveryImageProfiles(
  samples: IAutoMovieRecoveryImageProfilesFitting.ISamples,
  spans: number,
  minimumRankRatio: number,
): IAutoMovieRecoveryImageProfilesFitting.IResult {
  const fitted: IAutoMovieRecoveryScalarProfilesFitting.IResult =
    fitRecoveryScalarProfiles(
      samples,
      spans,
      minimumRankRatio,
    );
  const result: IAutoMovieEllipticLoft = {
    spans: fitted.spans.map(
      (
        span: (typeof fitted.spans)[number],
      ): IAutoMovieEllipticLoft["spans"][number] => {
        if (
          span.profiles.length !== 4 ||
          span.profiles
            .slice(0, 2)
            .some((profile: number[]): boolean =>
              profile.some((value: number): boolean => value <= 0),
            )
        )
          throw new Error(
            "unsupported-profile: fitted radius Bernstein controls must remain positive",
          );
        return {
          interval: {
            lowerY: span.interval[0],
            upperY: span.interval[1],
          },
          radiusX: span.profiles[0],
          radiusZ: span.profiles[1],
          centreX: span.profiles[2],
          centreZ: span.profiles[3],
        };
      },
    ),
  };
  return { loft: result, rankRatio: fitted.rankRatio };
}
