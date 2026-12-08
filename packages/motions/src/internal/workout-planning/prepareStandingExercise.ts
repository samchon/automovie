import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanRangeLimit } from "../reach-range/prepareHumanRangeLimit";
import { STANDING_WORKOUT_BOTH_FEET } from "./standing-workout/STANDING_WORKOUT_BOTH_FEET";
import { STANDING_WORKOUT_CUTS } from "./standing-workout/STANDING_WORKOUT_CUTS";
import type { StandingWorkoutStep } from "./standing-workout/StandingWorkoutStep";
import { standingWorkoutArms } from "./standing-workout/standingWorkoutArms";
import { standingWorkoutLegs } from "./standing-workout/standingWorkoutLegs";
import { standingWorkoutPitched } from "./standing-workout/standingWorkoutPitched";
import { standingWorkoutUpright } from "./standing-workout/standingWorkoutUpright";
import { varyStandingWorkoutSteps } from "./standing-workout/varyStandingWorkoutSteps";

/**
 * Plan a standing bodyweight exercise counted in repetitions
 * (`IAutoMovieMotionHumanExercise`).
 *
 * A squat lowers over both planted feet until the thighs stand 60, 45 or 0
 * degrees above the horizontal (quarter, half, parallel), the shanks leaning
 * 15, 25 or 35 degrees forward and the trunk pitching 15, 25 or 40, the arms
 * rising ahead to counter the hips' travel back. The pelvis tilts with the
 * trunk while the hip has flexion left and the lumbar spine flexes the rest;
 * the legs keep the stance's turn-out, the knees tracking over the toes, and
 * each repetition rises back into the stance. Each repetition lowers over
 * the eccentric seconds, pauses at `bottom`, rises over the concentric
 * seconds and pauses 0.3 s at `top` (ACSM's Guidelines, 11th ed.; the angles
 * and seconds are the contract's provisional ones). Each moving span is its
 * own trial of the performer's timing, a novice's less regular.
 *
 * @param context The standing entry and the exercise.
 * @returns The prepared repetitions.
 * @throws {AutoMovieMotionHumanRefusal} `base` on a nonstanding or unplanted
 *   entry, `parameter` on a count that is not a positive whole number or a
 *   negative tempo span, and `parameter` on `kind` for a kind this law does
 *   not plan yet (#4885).
 */
export function prepareStandingExercise(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const { params } = context;
  if (params.kind !== "squat")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "kind",
      value: params.kind,
      reason: "this exercise law plans the squat only so far",
      fix: "use the squat, or a workout row of AutoMovieMotionHumanWorkout.workout",
    });
  const tempo: IAutoMovieMotionHumanExercise.ITempo = params.tempo ?? TEMPO;
  for (const [axis, value] of Object.entries(tempo))
    AutoMovieMotionHumanRefusal.Bound.least(`tempo.${axis}`, value, 0, "s");
  const depth: ISquatDepth = SQUAT_DEPTHS[params.depth ?? "parallel"];
  // The thigh's angle from the vertical in the world; the body's pitch
  // carries the legs, so each joint is its world angle less the one above.
  const thigh: number = 90 - depth.thigh;
  // The pelvis tilts with the trunk only while the hip has flexion left; past
  // its limit the lumbar spine flexes the rest of the lean, as a deep squat's
  // pelvis tucks under at the bottom.
  const pelvis: number = Math.min(depth.trunk, HIP_FLEXION - thigh);
  // The legs keep the stance's turn-out, so the knees track over the toes,
  // and the key bends them in their sagittal planes only.
  const stance: IAutoMovieMotionHumanJoints.Angles = context.entry.posture.joints;
  const bend = (angles: IAutoMovieMotionHumanJoints.Angles): IAutoMovieMotionHumanJoints.Angles =>
    Object.fromEntries(
      Object.entries(angles).map(([bone, [flexion]]) => {
        const [, abduction, twist] = stance[bone as keyof typeof stance] ?? [0, 0, 0];
        return [bone, [flexion, abduction, twist]];
      }),
    );
  const bottom: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutPitched(
    pelvis,
    -depth.trunk / 2,
    {
      ...bend({
        spine: [(stance.spine?.[0] ?? 0) + depth.trunk - pelvis, 0, 0],
        ...standingWorkoutLegs(thigh + pelvis, thigh + depth.shank, depth.shank),
      }),
      // The arms reach level ahead: the pitch already lays a hanging arm
      // back by the trunk's angle, so the shoulder flexes past a right angle
      // by as much.
      ...standingWorkoutArms([90 + depth.trunk, 5, 0], 5),
    },
  );
  // Each repetition rises back into the stance it started from.
  const top: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutUpright(
    standingWorkoutArms([0, 5, 0], 5),
  );
  const steps: [StandingWorkoutStep, ...StandingWorkoutStep[]] = [
    {
      leave: "eccentricStart",
      arrive: "bottom",
      seconds: tempo.eccentricDuration,
      hold: tempo.bottomPauseDuration,
      key: bottom,
    },
    {
      leave: "concentricStart",
      arrive: "top",
      seconds: tempo.concentricDuration,
      hold: TOP,
      key: top,
    },
  ];
  const { phases, keys }: IAutoMovieMotionHumanPhases.IRepeated<IAutoMovieMotionHumanExerciseKey.IKey> =
    AutoMovieMotionHumanPhases.repeat(context, {
      enter: { name: "enter", length: 0 },
      count: params.count ?? 3,
      steps: varyStandingWorkoutSteps(params.kind, steps),
      end: "relax",
      ...(params.manner === undefined ? {} : { manner: params.manner }),
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.support(context, {
      phases,
      contacts: STANDING_WORKOUT_BOTH_FEET.map(
        (side): IAutoMovieMotionHumanBase.ISupportContact<string> =>
          AutoMovieMotionHumanFoot.entryContact(context, side),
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
    family: "exercise",
    parts: [],
    interrupts: {
      ...STANDING_WORKOUT_CUTS,
      exercise: STANDING_WORKOUT_CUTS.stand!,
    },
  });
}

/** A squat depth's thigh above the horizontal, shank lean and trunk pitch, degrees. */
interface ISquatDepth {
  thigh: number;
  shank: number;
  trunk: number;
}

/** The contract's provisional squat depths. */
const SQUAT_DEPTHS: Readonly<Record<IAutoMovieMotionHumanExercise.Depth, ISquatDepth>> = {
  quarter: { thigh: 60, shank: 15, trunk: 15 },
  half: { thigh: 45, shank: 25, trunk: 25 },
  parallel: { thigh: 0, shank: 35, trunk: 40 },
};

/** The hip's flexion limit, degrees. */
const HIP_FLEXION: number = prepareHumanRangeLimit("leftUpperLeg")("flexion")!;

/** The contract's 2-0-1 tempo (provisional). */
const TEMPO: IAutoMovieMotionHumanExercise.ITempo = {
  eccentricDuration: 2,
  bottomPauseDuration: 0,
  concentricDuration: 1,
};

/** The pause on top of each repetition, seconds. */
const TOP: number = 0.3;
