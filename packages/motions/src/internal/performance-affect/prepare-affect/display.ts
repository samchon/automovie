import { AutoMovieCoreRandom } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanAffect,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../../../internal/prepared-tracks/prepareHumanJointTrack";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import type { IBoneAngles } from "./IBoneAngles";
import type { IDisplayForm } from "./IDisplayForm";
import type { IKey } from "./IKey";
import type { IPulse } from "./IPulse";
import { formOf } from "./formOf";

/** One display's tracks, refused where its length cannot fit it. */
export function display(
  shown: IAutoMovieMotionHumanAffect.IDisplay,
): IAutoMovieResult<readonly IAutoMovieMotionHumanPreparedJoint[], IAutoMovieMotionError, null> {
  const form: IDisplayForm = formOf(shown.kind);
  const length: number = shown.duration ?? form.length;
  const duration: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "duration",
    length,
    {
      kind: "range",
      minimum: form.least,
      maximum: null,
      unit: "s",
      open: "minimum",
    },
  );
  if (!duration.success)
    return {
      ...duration,
      errors: duration.errors.map((
        error: IAutoMovieMotionError,
      ): IAutoMovieMotionError => ({
        ...error, location: { ...error.location, filmTime: shown.time },
      })),
    };
  const amplitude: number = shown.amplitude ?? 1;
  const start: number = shown.time;
  const end: number = start + length;
  const value: readonly IAutoMovieMotionHumanPreparedJoint[] = form.pulses({
    length,
    amplitude,
    random: AutoMovieCoreRandom.createRandom(
      AutoMovieCoreRandom.deriveSeed(
        "affect",
        shown.seed ?? `${shown.kind}@${start}`,
      ),
    ),
  }).flatMap(
    (pulse: IPulse): IAutoMovieMotionHumanPreparedJoint[] =>
      pulse.angles.map(
        ([bone, angles]: IBoneAngles): IAutoMovieMotionHumanPreparedJoint =>
          prepareHumanJointTrack({
            start,
            end,
            bone,
            blend: "add",
            angles: pulse.keys.map(([time, value]: IKey) => ({
              type: "stop" as const,
              time: start + time,
              value: {
                x: amplitude * value * angles[0],
                y: amplitude * value * angles[1],
                z: amplitude * value * angles[2],
              },
            })),
          }),
      ),
  );
  return { success: true, value };
}
