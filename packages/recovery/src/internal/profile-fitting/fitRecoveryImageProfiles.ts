import type {
  IAutoMovieEllipticLoft,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryImageProfilesFitting,
  IAutoMovieRecoveryScalarProfilesFitting,
} from "../contracts";

import { noteRecoverySettings } from "../operation-settings/noteRecoverySettings";
import { MILLIMETRES_PER_METRE } from "../units/MILLIMETRES_PER_METRE";
import { RecoveryExtentRefusal } from "./RecoveryExtentRefusal";
import { fitRecoveryScalarProfiles } from "./fitRecoveryScalarProfiles";

/**
 * Fits aligned ellipse centres and radii in one cubic spline chart.
 *
 * Each millimetre row lists radii before centres. First and last stations set
 * the chart. Controls use metres. Invalid input and insufficient rank throw. A
 * radius whose controls reach zero throws a {@link RecoveryExtentRefusal}.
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
    for (
      const [profile, controls] of
      [
        ["radiusX", rx],
        ["radiusZ", rz],
      ] as const
    ) {
      const lowest: number = Math.min(...controls);
      if (lowest <= 0)
        throw new RecoveryExtentRefusal({
          profile,
          lowerYMm: span.interval[0] * MILLIMETRES_PER_METRE,
          upperYMm: span.interval[1] * MILLIMETRES_PER_METRE,
          lowestMm: lowest * MILLIMETRES_PER_METRE,
        });
    }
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
  return noteRecoverySettings(
    { loft: { spans: outSpans }, rankRatio: fitted.rankRatio },
    fitted.findings ?? [],
  );
}
