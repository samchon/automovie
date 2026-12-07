import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWorkoutDance,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { BALLET_STEP_TURNOUT } from "../../dance-choreography/BALLET_STEP_TURNOUT";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { createWorkoutHeldPoseStep } from "../phase/createWorkoutHeldPoseStep";
import { createWorkoutStep } from "../phase/createWorkoutStep";
import { WORKOUT_STANDING_ANKLES } from "../stance/WORKOUT_STANDING_ANKLES";
import { WORKOUT_STANDING_FEET } from "../stance/WORKOUT_STANDING_FEET";
import { WORKOUT_STANDING_LEFT_FOOT } from "../stance/WORKOUT_STANDING_LEFT_FOOT";
import { standingKind } from "../stance/standingKind";

/**
 * Provisional ballet, breaking and street-rock keys. The pli?, relev? and
 * arabesque follow Vaganova's Basic Principles of Classical Ballet. Pinned
 * feet keep their floor addresses during the stance changes.
 */
export const WORKOUT_DANCE_ROWS: Readonly<
  Record<
    IAutoMovieMotionHumanWorkoutDance.Name,
    IAutoMovieMotionHumanWorkoutKind
  >
> = {
  /**
   * An arabesque: on the left foot, the right leg raised straight behind, the
   * arms out, held 3 s.
   */
  arabesque: standingKind(
    ["leftFoot"],
    WORKOUT_STANDING_LEFT_FOOT,
    1.5,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 15 },
          { shoulder: 60, raise: 70, elbow: 10 },
          { turn: BALLET_STEP_TURNOUT / 2, hip: 15, knee: 0 },
          { turn: BALLET_STEP_TURNOUT, hip: -40, knee: 0, ankle: -30 },
        ),
        0,
        3,
      ),
    ],
  ),

  /**
   * A baby freeze: down onto both hands, the hips and knees folded over the
   * elbows, the feet off the floor, held 2 s.
   */
  babyFreeze: {
    base: "leaning",
    anchor: "hips",
    pin: ["leftHand", "rightHand"],
    hands: true,
    supports: [
      { part: "leftHand", kind: "plant" },
      { part: "rightHand", kind: "plant" },
    ],
    enter: 1.5,
    count: 1,
    route: (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 75, neck: 20 },
          {
            hip: 110,
            knee: 110,
            ankle: -20,
            shoulder: 75,
            raise: 15,
            elbow: 80,
          },
        ),
        0,
        2,
      ),
    ],
  },

  /**
   * A street rock: the knees bounce and the chest and head isolate left and
   * right on alternate counts, four times.
   */
  streetRock: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    0.5,
    4,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { chest: [5, 0, 15], spine: [5, 0, 5], neck: 10 },
          {
            hip: 15,
            knee: 25,
            ankle: 12,
            shoulder: 20,
            raise: 15,
            elbow: 70,
          },
        ),
        0.25,
        "drop",
        "down",
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { chest: [0, 0, -15], spine: [0, 0, -5], neck: -5 },
          { hip: 5, knee: 8, ankle: 4, shoulder: 20, raise: 15, elbow: 70 },
        ),
        0.25,
        "rock",
        "up",
      ),
    ],
  ),
};
