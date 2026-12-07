import { AutoMovieEngineCollision } from "@automovie/engine";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePlacedContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlacedObligation } from "./IPlacedObligation";
import { checked } from "./checked";

/**
 * Measure a support or grip and witness it with the observed point and each
 * measure against its limit.
 */
export function measureContact(
  input: IAutoMoviePlacedContact.IProps,
): IPlacedObligation {
  const result: IAutoMoviePlacedContact.IResult =
    AutoMovieEngineCollision.measurePlacedContact(input);
  if (!result.success && result.type === "unsupported")
    return {
      success: false,
      type: "unsupported",
      reason:
        "The declared contact point, rigid frame or target was unavailable.",
    };
  if (result.violations.length === 0) return checked(result.violations);
  const point: IAutoMovieVector3 | undefined =
    input.kind === "support"
      ? input.sample?.point
      : input.sample?.prop?.position;
  const witness: IAutoMovieInspectionDiagnostics.IWitness =
    point !== undefined && point !== null
      ? { point: { x: point.x, y: point.y, z: point.z } }
      : {};
  if (!result.success && result.type === "invalid")
    return { success: true, violations: result.violations, witness };
  const measurements: IAutoMovieInspectionDiagnostics.IMeasurement[] =
    result.kind === "support" && input.kind === "support"
      ? [
          { name: "gap", value: result.gap, limit: input.maxGap, unit: "m" },
          { name: "slip", value: result.slip, limit: input.maxSlip, unit: "m" },
        ]
      : result.kind === "grip" && input.kind === "grip"
        ? [
            {
              name: "distance",
              value: result.distance,
              limit: input.maxDistance,
              unit: "m",
            },
            {
              name: "angle",
              value: result.angle,
              limit: input.maxAngle,
              unit: "rad",
            },
          ]
        : [];
  return {
    success: true,
    violations: result.violations,
    witness: { ...witness, measurements },
  };
}
