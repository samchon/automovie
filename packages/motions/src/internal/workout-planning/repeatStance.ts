import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanWorkoutLoad,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { performLayered } from "../layered-action/performLayered";
import type { IStandingWorkoutRow } from "./standing-workout/IStandingWorkoutRow";
import { STANDING_WORKOUT_BOTH_FEET } from "./standing-workout/STANDING_WORKOUT_BOTH_FEET";
import { STANDING_WORKOUT_CUTS } from "./standing-workout/STANDING_WORKOUT_CUTS";
import { STANDING_WORKOUT_REST } from "./standing-workout/STANDING_WORKOUT_REST";

/** The occurrence's choices over a row. */
export interface IRepeatStance {
  /** Whole repetitions; the row's own when absent. */
  count?: number;

  /** Seconds each held arrival lasts; the row's own when absent. */
  hold?: number;

  /** Keep the last pose through the end. */
  stay?: boolean;

  /** Tempo of the moves and scale of the holds. */
  manner?: IAutoMovieMotionManner;

  /** The prop a hand already holds. */
  load?: Pick<IAutoMovieMotionHumanWorkoutLoad.IParams, "prop" | "hand">;

  /**
   * Do a row authored for the right side on the left: every key and every
   * bearing foot reflected through the body's midplane.
   */
  mirrored?: boolean;
}

/** Pass a row's postures over its bearing feet, then stand again. */
export function repeatStance(
  context: IAutoMovieMotionHumanActionContext,
  row: IStandingWorkoutRow,
  { count, hold, stay, manner, load, mirrored }: IRepeatStance,
): ReturnType<typeof performLayered> {
  const { timing, keys } = AutoMovieMotionHumanPhases.repeat({
    enter: { name: "enter", length: row.approach },
    ...(row.approach === 0 ? {} : { first: row.first }),
    count: count ?? row.count,
    steps: row.steps,
    hold,
    end: "relax",
    ...(stay === true
      ? {}
      : { release: { name: "release", length: row.approach } }),
    ...(stay === true || row.approach === 0
      ? {}
      : { last: STANDING_WORKOUT_REST }),
    manner,
  });
  return performLayered<string>(context, {
    timing: timing.props,
    body: [
      AutoMovieMotionHumanBase.support<string>({
        contacts: (row.feet ?? STANDING_WORKOUT_BOTH_FEET).map((side) =>
          AutoMovieMotionHumanFoot.entryContact(
            mirrored === true ? AutoMovieMotionHumanDominance.other(side) : side,
            row.point,
          ),
        ),
        keys: keys.map(({ time, value }) => ({
          time,
          posture: value,
          stop: true,
          ...(mirrored === true ? { mirrored } : {}),
        })),
        balance: "free",
        ends: "standing",
      }),
    ],
    limbs:
      load === undefined
        ? []
        : [
            AutoMovieMotionHumanCustody.prepareCarry<string>({
              prop: load.prop,
              sides: [load.hand ?? "right"],
              start: "start",
              end: "end",
            }),
          ],
    interrupts: STANDING_WORKOUT_CUTS,
  });
}
