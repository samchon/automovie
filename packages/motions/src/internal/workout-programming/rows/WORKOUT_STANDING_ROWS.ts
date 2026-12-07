import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWorkoutKind,
  IAutoMovieMotionHumanWorkoutStanding,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { exerciseKeyStood } from "../../exercise-keys/exerciseKeyStood";
import { createWorkoutStep } from "../phase/createWorkoutStep";
import { standingKind } from "../stance/standingKind";
import { WORKOUT_STANDING_FEET } from "../stance/WORKOUT_STANDING_FEET";
import { WORKOUT_STANDING_LEFT_FOOT } from "../stance/WORKOUT_STANDING_LEFT_FOOT";
import { WORKOUT_STANDING_ANKLES } from "../stance/WORKOUT_STANDING_ANKLES";
import { prepareWorkoutStandingRest } from "../stance/prepareWorkoutStandingRest";

/**
 * Standing lifts and warm-up rows use provisional angles from ACSM's
 * Guidelines (11th ed.) and NSCA's Essentials of Strength Training and
 * Conditioning (4th ed.). Pins preserve the bearing foot or feet. A named load
 * follows its existing grip.
 */
export const WORKOUT_STANDING_ROWS: Readonly<
  Record<
    IAutoMovieMotionHumanWorkoutStanding.Name,
    IAutoMovieMotionHumanWorkoutKind
  >
> = {
  /**
   * A deadlift: from standing down to the bar's height at the shins, the
   * trunk at 70 degrees over knees bent 75, the arms hanging, and back.
   */
  deadlift: {
    midfoot: true,
    ...standingKind(
      WORKOUT_STANDING_ANKLES,
      WORKOUT_STANDING_FEET,
      0,
      5,
      (
        body: IAutoMovieMotionHumanBody,
      ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
        prepareWorkoutStandingRest(body)(1.2),
        createWorkoutStep(
          prepareExerciseKeyFrom(body)(
            { pitch: 70, neck: -25 },
            { ...exerciseKeyStood(70, 75, 25), shoulder: 70, elbow: 3 },
          ),
          1.5,
          "lower",
          "bottom",
        ),
      ],
    ),
  },

  /**
   * A back squat: the hands at the shoulders, down to a level thigh and up.
   */
  backSquat: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    0.8,
    5,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(
        prepareExerciseKeyFrom(body)({}, { shoulder: 20, raise: 60, elbow: 140 }),
        1.2,
        "rise",
        "top",
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 35, neck: -10 },
          {
            ...exerciseKeyStood(35, 115, 30),
            shoulder: 20,
            raise: 60,
            elbow: 140,
          },
        ),
        1.8,
        "lower",
        "bottom",
      ),
    ],
  ),

  /**
   * A kettlebell swing: from the hinge with the arms between the legs to
   * standing with the arms level.
   */
  kettlebellSwing: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    0.8,
    8,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 50, neck: -20 },
          {
            ...exerciseKeyStood(50, 30, 10),
            shoulder: 25,
            raise: 0,
            elbow: 3,
          },
        ),
        0.5,
        "drop",
        "back",
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: -3 },
          { hip: -3, shoulder: 87, raise: 0, elbow: 3 },
        ),
        0.4,
        "swing",
        "float",
      ),
    ],
  ),

  /**
   * An overhead press: from the hands at the shoulders to the arms locked out
   * overhead.
   */
  overheadPress: {
    midfoot: true,
    ...standingKind(
      WORKOUT_STANDING_ANKLES,
      WORKOUT_STANDING_FEET,
      0.8,
      5,
      (
        body: IAutoMovieMotionHumanBody,
      ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
        createWorkoutStep(
          prepareExerciseKeyFrom(body)({}, { shoulder: 70, raise: 20, elbow: 140 }),
          1,
          "lower",
          "rack",
        ),
        createWorkoutStep(
          prepareExerciseKeyFrom(body)({}, { shoulder: 178, raise: 0, elbow: 3 }),
          1,
          "press",
          "lockout",
        ),
      ],
    ),
  },

  /**
   * Arm circles: both straight arms forward, overhead, out to the side and
   * down.
   */
  armCircles: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    0.3,
    5,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(
        prepareExerciseKeyFrom(body)({}, { elbow: 3 }),
        0.35,
        "lower",
        "down",
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)({}, { shoulder: 90, elbow: 3 }),
        0.35,
        "lift",
        "front",
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)({}, { shoulder: 175, elbow: 3 }),
        0.35,
        "raise",
        "up",
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)({}, { raise: 90, elbow: 3 }),
        0.35,
        "open",
        "side",
      ),
    ],
  ),

  /**
   * Leg swings: the right leg swung forward and back over the standing left
   * foot.
   */
  legSwings: standingKind(
    ["leftFoot"],
    WORKOUT_STANDING_LEFT_FOOT,
    0,
    6,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      prepareWorkoutStandingRest(body)(0.4),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)({}, {}, {}, { hip: 60, knee: 5 }),
        0.4,
        "swing",
        "front",
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 5 },
          {},
          { hip: 5 },
          { hip: -15, knee: 15 },
        ),
        0.5,
        "swingBack",
        "behind",
      ),
    ],
  ),

  /**
   * Butt kicks in place: one heel brought to the seat, alternating.
   */
  buttKicks: standingKind(
    ["hips"],
    [],
    0,
    8,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      prepareWorkoutStandingRest(body)(0.2),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)({}, { elbow: 80 }, {}, { knee: 120 }),
        0.2,
        "kick",
        "heelUp",
      ),
    ],
    true,
  ),

  /**
   * The B-skip in place: the knee driven up and the shank reached forward,
   * alternating.
   */
  bSkip: standingKind(
    ["hips"],
    [],
    0,
    6,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      prepareWorkoutStandingRest(body)(0.25),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)({}, { elbow: 80 }, {}, { hip: 90, knee: 90 }),
        0.25,
        "drive",
        "kneeUp",
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)({}, { elbow: 80 }, {}, { hip: 70, knee: 10 }),
        0.15,
        "extend",
        "reach",
      ),
    ],
    true,
  ),

  /**
   * A skipping rope's hops: both feet off the floor by 3 % of the stature
   * (provisional), the elbows at the sides.
   */
  jumpRope: standingKind(
    ["hips"],
    [],
    0.3,
    10,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(
        prepareExerciseKeyFrom(body)({}, { raise: 15, elbow: 80 }),
        0.15,
        "land",
        "landed",
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { lift: 0.03 },
          { ankle: -25, raise: 15, elbow: 80 },
        ),
        0.15,
        "hop",
        "airborne",
      ),
    ],
  ),
};
