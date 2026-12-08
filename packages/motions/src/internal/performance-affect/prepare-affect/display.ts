import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAffect,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../../../internal/prepared-tracks/prepareHumanJointTrack";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IBoneAngles } from "./IBoneAngles";
import type { IDisplayForm } from "./IDisplayForm";
import type { IKey } from "./IKey";
import type { IPulse } from "./IPulse";
import { formOf } from "./formOf";

/** One display's tracks, refused where its length cannot fit it. */
export function display(
  shown: IAutoMovieMotionHumanAffect.IDisplay,
): readonly IAutoMovieMotionHumanPreparedJoint[] {
  const form: IDisplayForm = formOf(shown.kind);
  const length: number = shown.duration ?? form.length;
  AutoMovieMotionHumanRefusal.Bound.above("duration", length, form.least, "s");
  const amplitude: number = shown.amplitude ?? 1;
  const start: number = shown.time;
  const end: number = start + length;
  return form.pulses({
    length,
    amplitude,
    random: AutoMovieEngineRandom.createRandom(
      AutoMovieEngineRandom.deriveSeed(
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
}
