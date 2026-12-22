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
    fitRecoveryScalarProfiles(samples, spans, minimumRankRatio);
  const fittedSpans = fitted.spans;
  const outSpans: IAutoMovieEllipticLoft["spans"] = new Array<
    IAutoMovieEllipticLoft["spans"][number]
  >(fittedSpans.length);
  for (let i: number = 0; i < fittedSpans.length; ++i) {
    const span = fittedSpans[i]!;
    const rx = span.profiles[0]!;
    const rz = span.profiles[1]!;
    if (
      rx[0] <= 0 ||
      rx[1] <= 0 ||
      rx[2] <= 0 ||
      rx[3] <= 0 ||
      rz[0] <= 0 ||
      rz[1] <= 0 ||
      rz[2] <= 0 ||
      rz[3] <= 0
    )
      throw new Error(
        "unsupported-profile: fitted radius Bernstein controls must remain positive",
      );
    outSpans[i] = {
      interval: {
        lowerY: span.interval[0],
        upperY: span.interval[1],
      },
      radiusX: rx,
      radiusZ: rz,
      centreX: span.profiles[2]!,
      centreZ: span.profiles[3]!,
    };
  }
  return { loft: { spans: outSpans }, rankRatio: fitted.rankRatio };
}
