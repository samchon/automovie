import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { actWithHand } from "../guard-pose/actWithHand";
import { performLayered } from "../layered-action/performLayered";
import { actWithHolder } from "../prop-custody/actWithHolder";
import type { IStandingWorkoutRow } from "./standing-workout/IStandingWorkoutRow";
import { STANDING_WORKOUT_BOTH_FEET } from "./standing-workout/STANDING_WORKOUT_BOTH_FEET";
import { STANDING_WORKOUT_CUTS } from "./standing-workout/STANDING_WORKOUT_CUTS";
import { STANDING_WORKOUT_REST } from "./standing-workout/STANDING_WORKOUT_REST";
import type { IRepeatStance } from "./IRepeatStance";

/** Pass a row's postures over its bearing feet, then stand again. */
export function repeatStance(
  context: IAutoMovieMotionHumanActionContext,
  row: IStandingWorkoutRow,
  { count, hold, stay, manner, load, side }: IRepeatStance,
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
  const support = (mirrored: boolean): IAutoMovieMotionHumanOperand<string> =>
    AutoMovieMotionHumanBase.support<string>({
      contacts: (row.feet ?? STANDING_WORKOUT_BOTH_FEET).map((foot) =>
        AutoMovieMotionHumanFoot.entryContact(
          mirrored ? AutoMovieMotionHumanDominance.other(foot) : foot,
          row.point,
        ),
      ),
      keys: keys.map(({ time, value }) => ({
        time,
        posture: value,
        stop: true,
        ...(mirrored ? { mirrored } : {}),
      })),
      balance: "free",
      ends: "standing",
    });
  return performLayered<string>(context, {
    timing: timing.props,
    body: [
      side === undefined
        ? support(false)
        : actWithHand(side, (working) => support(working === "left")),
    ],
    limbs:
      load === undefined
        ? []
        : [
            actWithHolder(load.prop, load.hand, (side) =>
              AutoMovieMotionHumanCustody.prepareCarry<string>({
                prop: load.prop,
                sides: [side],
                start: "start",
                end: "end",
              }),
            ),
          ],
    interrupts: STANDING_WORKOUT_CUTS,
  });
}
