import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";
import type { IStandingWorkoutRow } from "./standing-workout/IStandingWorkoutRow";
import { STANDING_WORKOUT_CUTS } from "./standing-workout/STANDING_WORKOUT_CUTS";
import { STANDING_WORKOUT_ROWS } from "./standing-workout/STANDING_WORKOUT_ROWS";
import { STANDING_WORKOUT_UPPER_BODY } from "./standing-workout/STANDING_WORKOUT_UPPER_BODY";
import { standingWorkoutUpright } from "./standing-workout/standingWorkoutUpright";
import { varyStandingWorkoutSteps } from "./standing-workout/varyStandingWorkoutSteps";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";

/** Bind the standing repetition and any carried load to the workout clock. */
export function prepareStandingWorkout(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IStanding | AutoMovieMotionHumanWorkout.ILoaded>,
): ReturnType<typeof prepareHumanSupportedAction> {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const { params, entry }: typeof context = context;
  const row: IStandingWorkoutRow = STANDING_WORKOUT_ROWS[params.kind];
  const { phases, keys }: IAutoMovieMotionHumanPhases.IRepeated<IAutoMovieMotionHumanExerciseKey.IKey> =
    AutoMovieMotionHumanPhases.repeat(context, {
      enter: { name: "enter", length: row.approach },
      ...(row.approach === 0 ? {} : { first: row.first }),
      count: params.count ?? row.count,
      steps: varyStandingWorkoutSteps(params.kind, row.steps),
      hold: params.hold,
      end: "relax",
      ...(params.stay === true
        ? {}
        : {
            release: { name: "release", length: row.approach },
            ...(row.approach === 0 ? {} : { last: standingWorkoutUpright(entry.posture.joints) }),
          }),
      manner: params.manner,
    });
  const load: readonly IAutoMovieMotionHumanPreparedPart[] = params.load !== undefined
    ? [
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: params.load.prop,
          sides: [params.load.hand ?? "right"],
          start: "start",
          end: "end",
        }),
      ]
    : [];
  if (row.feet !== undefined)
    return prepareHumanSupportedAction(
      context,
      phases,
      AutoMovieMotionHumanBase.support(context, {
        phases,
        contacts: row.feet.map(
          (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.ISupportContact<string> =>
            AutoMovieMotionHumanFoot.entryContact(context, side, row.point),
        ),
        keys: keys.map(
          ({ time, value }): IAutoMovieMotionHumanBase.ISupportKey<string> => ({
            time,
            posture: value,
            stop: true,
          }),
        ),
        balance: "free",
        ends: "standing",
      }),
      (base) => AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base: base,
        parts: load,
        interrupts: STANDING_WORKOUT_CUTS,
      }),
    );
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanPose.keys(context, {
        phases,
        channels: STANDING_WORKOUT_UPPER_BODY,
        keys: [
          { time: "start", posture: entry.posture },
          ...keys.map(
            ({ time, value }: IAutoMovieMotionHumanPhases.IRepeatedKey<IAutoMovieMotionHumanExerciseKey.IKey>):
              IAutoMovieMotionHumanPose.IKey<string> => ({
                time,
                posture: {
                  ...entry.posture,
                  joints: { ...entry.posture.joints, ...value.joints },
                },
              }),
          ),
        ],
      }),
      ...load,
    ],
    interrupts: STANDING_WORKOUT_CUTS,
  });
}
