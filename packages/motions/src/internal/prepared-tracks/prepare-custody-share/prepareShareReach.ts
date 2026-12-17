import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import type { IShareReachKey } from "./IShareReachKey";

/** Ask the reach owner for a non-arm adjustment for the outlying holder. */
export function prepareShareReach(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
  keys: readonly IShareReachKey[],
  side: AutoMovieHumanSide,
  rung: Exclude<IAutoMovieMotionHumanDefault.Recourse, "lean">,
): ReturnType<typeof AutoMovieMotionHumanReach.arm> {
  // The entered posture already owns time zero. No step, turn or lowering
  // can reach a fresh wrist goal in zero seconds. The shared fit still
  // checks every grip, including that initial pose, on the adjusted base.
  const ordered: readonly IShareReachKey[] = keys
    .filter((key: IShareReachKey): boolean => key.time > 0)
    .sort((a: IShareReachKey, b: IShareReachKey): number => a.time - b.time);
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<string>> =
    AutoMovieMotionHumanPhases.sequenceResult<string>(context, {
      phases: [0, ...ordered.map(({ time }): number => time)]
        .filter((time: number, i: number, times: number[]): boolean =>
          time < end && (i === 0 || time > times[i - 1]!),
        )
        .map((time: number, i: number, times: number[]) => ({
          name: `key${time}`,
          length: (times[i + 1] ?? end) - time,
          fixed: true,
          event: false,
        })),
    });
  if (!timed.success) return timed;
  const phases: IAutoMovieMotionHumanPhases<string> = timed.value;
  const fitted: ReturnType<typeof AutoMovieMotionHumanReach.arm> = AutoMovieMotionHumanReach.arm(
    context,
    {
      phases,
      side,
      recourse: [rung],
      stages: ordered.map(({ time, goal }) => ({
        type: "goal",
        start: time === end ? "end" : `key${time}`,
        goal,
      })),
    },
  );
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(timed.warnings ?? []),
    ...(fitted.warnings ?? []),
  ];
  const metadata: Pick<typeof fitted, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  if (!fitted.success) return { ...fitted, ...metadata };
  const fit: IAutoMovieMotionHumanPreparedPart = fitted.value;
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    inputs: fit.inputs,
    tracks: fit.tracks.filter((
      track: IAutoMovieMotionHumanPreparedTrack,
    ): boolean =>
      track.type !== "limb" || track.limb !== `${side}Arm`,
    ),
    contacts: fit.contacts.filter(({ part }): boolean =>
      part === "leftFoot" || part === "rightFoot",
    ),
    defaults: fit.defaults,
    variations: fit.variations,
  });
  return { ...fitted, value, ...metadata };
}
