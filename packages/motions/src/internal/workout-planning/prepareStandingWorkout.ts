import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanWorkout } from "../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IStandingWorkoutRow } from "./standing-workout/IStandingWorkoutRow";
import { STANDING_WORKOUT_CUTS } from "./standing-workout/STANDING_WORKOUT_CUTS";
import { STANDING_WORKOUT_ENTERED } from "./standing-workout/STANDING_WORKOUT_ENTERED";
import { STANDING_WORKOUT_ROWS } from "./standing-workout/STANDING_WORKOUT_ROWS";
import { STANDING_WORKOUT_SUPPORTED } from "./standing-workout/STANDING_WORKOUT_SUPPORTED";
import { STANDING_WORKOUT_UPPER_BODY } from "./standing-workout/STANDING_WORKOUT_UPPER_BODY";
import type { StandingWorkoutMotion } from "./standing-workout/StandingWorkoutMotion";
import { standingWorkoutUpright } from "./standing-workout/standingWorkoutUpright";
import { varyStandingWorkoutSteps } from "./standing-workout/varyStandingWorkoutSteps";

/** Bind the standing repetition and any carried load to the workout clock. */
export function prepareStandingWorkout(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IStanding | AutoMovieMotionHumanWorkout.ILoaded>,
): ReturnType<StandingWorkoutMotion> {
  const standing: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!standing.success) return standing;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  const { params, entry }: typeof context = context;
  const row: IStandingWorkoutRow = STANDING_WORKOUT_ROWS[params.kind];
  const repeated: ReturnType<typeof AutoMovieMotionHumanPhases.repeat<IAutoMovieMotionHumanExerciseKey.IKey>> =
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
  if (!repeated.success) return repeated;
  const { phases, keys }: IAutoMovieMotionHumanPhases.IRepeated<IAutoMovieMotionHumanExerciseKey.IKey> = repeated.value;
  // The carried load, held in its hand from start to end.
  const load: IAutoMovieMotionHumanOperand<string>[] = params.load !== undefined
    ? [
        {
          type: "custodyCarry",
          props: {
            prop: params.load.prop,
            sides: [params.load.hand ?? "right"],
            start: "start",
            end: "end",
          },
        },
      ]
    : [];
  const feet: readonly AutoMovieHumanSide[] | undefined = row.feet;
  if (feet !== undefined)
    return withContactWarnings(STANDING_WORKOUT_SUPPORTED(context, {
      clocks: [phases],
      groups: [load],
      // The shared table keeps its identity in every occurrence.
      interrupts: STANDING_WORKOUT_CUTS,
      // The planted feet bear each repetition, read once timing succeeds.
      operands: [
        {
          type: "support",
          get props(): IAutoMovieMotionHumanPartSupport<string>["props"] {
            return {
              contacts: feet.map(
                (
                  side: AutoMovieHumanSide,
                ): IAutoMovieMotionHumanBase.ISupportContact<string> =>
                  AutoMovieMotionHumanFoot.entryContact(context, side, row.point),
              ),
              keys: keys.map(
                (
                  { time, value }: IAutoMovieMotionHumanPhases.IRepeatedKey<IAutoMovieMotionHumanExerciseKey.IKey>,
                ): IAutoMovieMotionHumanBase.ISupportKey<string> => ({
                  time,
                  posture: value,
                  stop: true,
                }),
              ),
              balance: "free",
              ends: "standing",
            };
          },
        },
      ],
    }), repeated);
  return withContactWarnings(STANDING_WORKOUT_ENTERED(context, {
    clocks: [phases],
    groups: [load],
    interrupts: STANDING_WORKOUT_CUTS,
    // The upper body repeats over the entered stance.
    operands: [
      {
        type: "poseKeys",
        get props(): IAutoMovieMotionHumanPartPoseKeys<string>["props"] {
          return {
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
          };
        },
      },
    ],
  }), repeated);
}
