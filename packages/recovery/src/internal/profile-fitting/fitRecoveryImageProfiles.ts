import type {
  IAutoMovieEllipticLoft,
  IAutoMovieRecoveryImageProfilesFitting,
  IAutoMovieRecoveryScalarProfilesFitting,
} from "@automovie/interface";
import { fitRecoveryScalarProfiles } from "./fitRecoveryScalarProfiles";

/**
 * Fits aligned ellipse centres and radii in one cubic spline chart.
 *
 * Each millimetre row lists radii before centres. First and last stations set
 * the chart. Controls use metres. Invalid input, insufficient rank or
 * nonpositive radii throw.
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
