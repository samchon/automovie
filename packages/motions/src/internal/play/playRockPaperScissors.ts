import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRepeat,
} from "../../authoring/index";
import { AutoMovieMotionHumanRefusal } from "../../law/index";
import type { AutoMovieMotionHumanPlay } from "../../play/AutoMovieMotionHumanPlay";
import { PUMPS } from "./PUMPS";
import { SIGNS } from "./SIGNS";

/**
 * Pump a fist three times, then show a selected rock-paper-scissors sign.
 */
export function playRockPaperScissors(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanPlay.IRockPaperScissors>,
): IAutoMovieMotionHumanPrepared {
  const { side, sign, flexion, pump } = context.params;
  AutoMovieMotionHumanEntry.base(context, ["standing", "seated"]);
  AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
  const beat: number = AutoMovieMotionHumanRefusal.Bound.above(
    "beat",
    context.params.beat,
    0,
    "s",
  );
  const hold: number = AutoMovieMotionHumanRefusal.Bound.above(
    "hold",
    context.params.hold,
    0,
    "s",
  );
  const phases: IAutoMovieMotionHumanPhases<
    | "start"
    | "prepare"
    | "pump1"
    | "pump2"
    | "pump3"
    | "present"
    | "reveal"
    | "relax"
    | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "prepare", length: beat, fixed: true, event: false },
      { name: "pump1", length: beat, fixed: true },
      { name: "pump2", length: beat, fixed: true },
      { name: "pump3", length: beat, fixed: true },
      { name: "present", length: beat, fixed: true, event: false },
      { name: "reveal", length: hold, fixed: true },
      { name: "relax", length: beat, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanPose.add(context, {
        phases,
        start: "start",
        end: "end",
        rise: beat,
        fall: beat,
        angles: { [`${side}LowerArm`]: [flexion, 0, 0] },
      }),
      ...PUMPS.map(([start, end]) =>
        AutoMovieMotionHumanRepeat.of(context, {
          phases,
          start,
          end,
          count: 1,
          stroke: {
            type: "joint",
            angles: { [`${side}LowerArm`]: [pump, 0, 0] },
          },
        }),
      ),
      AutoMovieMotionHumanHand.sequence(context, {
        phases,
        side,
        keys: [
          { time: "pump1", digits: SIGNS.rock, stop: true },
          { time: "present", digits: SIGNS.rock, stop: true },
          { time: "reveal", digits: SIGNS[sign], stop: true },
          { time: "relax", digits: SIGNS[sign], stop: true },
        ],
        back: "end",
      }),
    ],
    decisive: "reveal",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "gesture", window: "fromRelax", blend: "smooth" }],
    }),
  });
}
