import type { IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";

/** Describe a camera measurement the current frame could not supply. */
export function refuseCameraMeasurement<
  Kind extends "near-clip" | "near-surface" | "frame-edge" | "placed-pixels",
>(
  kind: Kind,
  cause: AutoMovieRenderInspectionCamera.IMeasurementError<Kind>["cause"],
  path: string,
  value: unknown,
  reason: string,
  fix: string,
): IAutoMovieResult.IFailure<null, AutoMovieRenderInspectionCamera.IMeasurementError<Kind>> {
  return {
    success: false,
    value: null,
    errors: [{
      domain: "inspection",
      kind,
      severity: "error",
      cause,
      path,
      value,
      expected: "A complete measurement of the delivered frame",
      reason,
      fix,
    }],
  };
}
