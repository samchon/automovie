import { AutoMovieEngineCollision } from "@automovie/engine";
import type {
  IAutoMoviePlacedContinuity,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlacedObligation } from "./IPlacedObligation";
import { checked } from "./checked";

/**
 * Measure a transform, step or custody rule, witnessing a failed continuous
 * step with its incoming point, film interval and measured motion.
 */
export function measureContinuity(
  input: IAutoMoviePlacedContinuity.IProps,
): IPlacedObligation {
  const result: IAutoMoviePlacedContinuity.IResult =
    AutoMovieEngineCollision.measurePlacedContinuity(input);
  if (!result.success && result.type === "excluded")
    return {
      success: false,
      type: "excluded",
      reason: "The source declared a cut or intentional discontinuity.",
    };
  if (!result.success && result.type === "unsupported")
    return {
      success: false,
      type: "unsupported",
      reason:
        "An authoritative source transform, endpoint or holder was unavailable.",
    };
  if (
    result.violations.length === 0 ||
    input.kind !== "step" ||
    result.motion === undefined ||
    input.before === undefined ||
    input.after === undefined
  )
    return checked(result.violations);
  const point: IAutoMovieVector3 = input.after.transform.translation;
  return {
    success: true,
    violations: result.violations,
    witness: {
      point: { x: point.x, y: point.y, z: point.z },
      time: { filmTime: input.after.seconds },
      interval: { start: input.before.seconds, end: input.after.seconds },
      measurements: [
        {
          name: "distance",
          value: result.motion.distance,
          unit: "m",
          ...(input.maxDistance === undefined
            ? {}
            : { limit: input.maxDistance }),
        },
        {
          name: "angle",
          value: result.motion.angle,
          unit: "rad",
          ...(input.maxAngle === undefined ? {} : { limit: input.maxAngle }),
        },
      ],
    },
  };
}
