import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../authoring/AutoMovieMotionHumanReach";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import type { IShareReachKey } from "./IShareReachKey";

/** Ask the reach owner for a non-arm adjustment for the outlying holder. */
export function prepareShareReach(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
  keys: readonly IShareReachKey[],
  side: AutoMovieHumanSide,
  rung: Exclude<IAutoMovieMotionHumanDefault.Recourse, "lean">,
): IAutoMovieMotionHumanPreparedPart {
  const ordered: readonly IShareReachKey[] = [...keys].sort(
    (a: IShareReachKey, b: IShareReachKey): number => a.time - b.time,
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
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
  const fit: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.arm(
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
  return prepareHumanPart({
    inputs: fit.inputs,
    tracks: fit.tracks.filter((track: IAutoMovieMotionHumanPreparedTrack): boolean =>
      track.type !== "limb" || track.limb !== `${side}Arm`,
    ),
    contacts: fit.contacts.filter(({ part }): boolean =>
      part === "leftFoot" || part === "rightFoot",
    ),
    defaults: fit.defaults,
    variations: fit.variations,
  });
}
