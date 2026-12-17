import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesScaled,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { admitPhaseDuration } from "./admitPhaseDuration";

/**
 * Resolve a body's scaled phase length before laying out the clock.
 *
 * At equal Froude numbers, speed scales with the square root of length.
 * A geometrically similar displacement therefore takes time proportional to
 * that same square root. See Alexander (1984), doi:10.1177/027836498400300205.
 */
export function readScaledPhaseLength(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: IAutoMovieMotionHumanPhasesScaled,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const reference: number = length.reference;
  if (!(reference > 0 && Number.isFinite(reference)))
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${axis}.reference`,
      value: reference,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "m",
        open: "minimum",
      },
      reason: `a reference ${length.by} of ${reference} m scales no length`,
      fix: "give the reference body's measure in positive metres",
    });
  const duration: ReturnType<typeof admitPhaseDuration> = admitPhaseDuration(
    `${axis}.duration`,
    length.duration,
  );
  if (!duration.success || duration.value === 0) return duration;
  const measure: IAutoMovieBodyMeasure = context.body.measure;
  const size: number =
    length.by === "legLength"
      ? measure.thigh + measure.shank
      : measure[length.by];
  const ratio: number = size / reference;
  // The size ratio can overflow or underflow even when its square root fits.
  const factor: number = Number.isFinite(ratio) && ratio >= 2 ** -1022
    ? Math.sqrt(ratio)
    : Math.sqrt(size) / Math.sqrt(reference);
  const value: number = duration.value * factor;
  if (!(value > 0 && Number.isFinite(value)))
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${axis}.duration`,
      value: duration.value,
      reason: "the scaled phase has no representable positive duration",
      fix: "supply a duration and body reference yielding finite positive seconds",
    });
  return { ...duration, value };
}
