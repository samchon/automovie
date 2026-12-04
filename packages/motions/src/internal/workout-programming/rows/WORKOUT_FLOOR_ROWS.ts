import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutFloor,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { standAbduction } from "../../../compose/locomotion/standAbduction";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { createWorkoutStep } from "../phase/createWorkoutStep";
import { createWorkoutHeldPoseStep } from "../phase/createWorkoutHeldPoseStep";
import { WORKOUT_FLOOR_REACH_RATIO } from "../floor/WORKOUT_FLOOR_REACH_RATIO";
import { prepareWorkoutPitchedPlank } from "../floor/prepareWorkoutPitchedPlank";
import { WORKOUT_FLOOR_PRONE_SUPPORT } from "../floor/WORKOUT_FLOOR_PRONE_SUPPORT";

/**
 * Prone pitch follows the body's arm reach. Other floor-row angles are
 * provisional from ACSM's Guidelines (11th ed.) and NSCA's Essentials of
 * Strength Training and Conditioning (4th ed.). The initial key sets the palm
 * stations, and the burpee has no jump.
 */
export const WORKOUT_FLOOR_ROWS: Readonly<
  Record<
    IAutoMovieMotionHumanWorkoutFloor.Name,
    IAutoMovieMotionHumanWorkoutKind
  >
> = {
  /**
   * A push-up: 1 s down, 1 s up (provisional).
   */
  pushUp: {
    base: "leaning",
    anchor: "hips",
    pin: ["leftToes", "rightToes"],
    hands: true,
    supports: WORKOUT_FLOOR_PRONE_SUPPORT,
    enter: 1.5,
    count: 5,
    route: (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(top(body), 1, "press", "top"),
      createWorkoutStep(bottom(body), 1, "lower", "bottom"),
    ],
  },

  /**
   * A wide push-up: the hands 30 degrees out (provisional).
   */
  widePushUp: {
    base: "leaning",
    anchor: "hips",
    pin: ["leftToes", "rightToes"],
    hands: true,
    supports: WORKOUT_FLOOR_PRONE_SUPPORT,
    enter: 1.5,
    count: 5,
    route: (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(top(body, 30), 1, "press", "top"),
      createWorkoutStep(bottom(body, 30), 1, "lower", "bottom"),
    ],
  },

  /**
   * A plank on the straight arms, held 30 s.
   */
  plank: {
    base: "leaning",
    anchor: "hips",
    pin: ["leftToes", "rightToes"],
    hands: true,
    supports: WORKOUT_FLOOR_PRONE_SUPPORT,
    enter: 1.5,
    count: 1,
    route: (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(top(body), 0, 30),
    ],
  },

  /**
   * A mountain climber: from the plank, one knee driven to the chest,
   * alternating; the hands bear and stay.
   */
  mountainClimber: {
    base: "leaning",
    anchor: "hips",
    pin: ["leftHand", "rightHand"],
    hands: true,
    // The hands and the planted foot bear throughout; the driving foot
    // bears only as it stands back in the plank, the right foot first and
    // the left on alternate repetitions.
    supports: [
      { part: "leftHand", kind: "plant" },
      { part: "rightHand", kind: "plant" },
      { part: "leftFoot", kind: "plant" },
      { part: "rightFoot", kind: "plant", at: ["extended"] },
    ],
    alternate: true,
    enter: 1.5,
    count: 8,
    route: (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => {
      const up: IAutoMovieMotionHumanExerciseKey.IKey = top(body);
      return [
        createWorkoutStep(up, 0.3, "back", "extended"),
        createWorkoutStep(
          prepareExerciseKeyFrom(body)(
            { pitch: up.pitch, neck: -20 },
            { toes: 70, shoulder: up.pitch, elbow: 5, wrist: -90 },
            {},
            { hip: 100, knee: 110, toes: 0 },
          ),
          0.3,
          "drive",
          "kneeIn",
        ),
      ];
    },
  },

  /**
   * A burpee without its jump: a crouch on the hands, the feet shot back to
   * the plank and brought in again.
   */
  burpee: {
    base: "leaning",
    anchor: "hips",
    pin: ["leftHand", "rightHand"],
    hands: true,
    // The hands bear throughout; the feet bear crouched and in the plank,
    // and leave the floor as they are shot back and brought in between.
    supports: [
      { part: "leftHand", kind: "plant" },
      { part: "rightHand", kind: "plant" },
      { part: "leftFoot", kind: "plant", at: ["crouched"] },
      { part: "rightFoot", kind: "plant", at: ["crouched"] },
      { part: "leftFoot", kind: "plant", at: ["plank"] },
      { part: "rightFoot", kind: "plant", at: ["plank"] },
    ],
    enter: 0.8,
    count: 3,
    route: (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 60, neck: -30 },
          {
            hip: 150,
            knee: 140,
            ankle: 25,
            toes: 30,
            shoulder: 60,
            elbow: 5,
            wrist: -70,
          },
        ),
        0.4,
        "feetIn",
        "crouched",
      ),
      createWorkoutStep(top(body), 0.4, "feetBack", "plank", 0.3),
    ],
  },

  /**
   * The downward dog of yoga: the hips high over the flat feet and the hands,
   * held 15 s (provisional).
   */
  downwardDog: {
    base: "leaning",
    anchor: "hips",
    pin: ["leftFoot", "rightFoot"],
    hands: true,
    supports: WORKOUT_FLOOR_PRONE_SUPPORT,
    enter: 2,
    count: 1,
    route: (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 140, neck: 10 },
          { hip: 105, ankle: 35, shoulder: 175, elbow: 3, wrist: -50 },
        ),
        0,
        15,
      ),
    ],
  },

  /**
   * The cobra of yoga: lying face down, the chest raised over the hands, held
   * 10 s (provisional).
   */
  cobra: {
    base: "lying",
    anchor: "hips",
    pin: ["leftUpperLeg", "rightUpperLeg"],
    hands: true,
    supports: [
      { part: "leftHand", kind: "plant" },
      { part: "rightHand", kind: "plant" },
    ],
    enter: 2.4,
    count: 1,
    route: (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 88, neck: -10 },
          { ankle: -45, shoulder: -10, raise: 20, elbow: 140, wrist: -80 },
        ),
        1.5,
        "lower",
        "prone",
      ),
      createWorkoutHeldPoseStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 78, spine: [-20, 0, 0], chest: [-20, 0, 0], neck: -25 },
          {
            hip: -10,
            ankle: -45,
            shoulder: -10,
            raise: 20,
            elbow: 140,
            wrist: -80,
          },
        ),
        1.5,
        10,
      ),
    ],
  },
};

/**
 * The top of a push-up: a straight body on the toes and the straight arms;
 * the hands `raise` degrees out, the relaxed arm's abduction when unstated
 * (`stand.abduction`).
 */
function top(
  body: IAutoMovieMotionHumanBody,
  raise: number = standAbduction(body),
): IAutoMovieMotionHumanExerciseKey.IKey {
  const keyed: ReturnType<typeof prepareExerciseKeyFrom> =
    prepareExerciseKeyFrom(body);
  return prepareWorkoutPitchedPlank(
    body,
    WORKOUT_FLOOR_REACH_RATIO * (body.measure.upperArm + body.measure.forearm),
    (pitch: number): IAutoMovieMotionHumanExerciseKey.IKey =>
      keyed(
        { pitch, neck: -20 },
        { toes: 70, shoulder: pitch, raise, elbow: 5, wrist: -90 },
      ),
  );
}

/**
 * The bottom of a push-up: the same line lowered until the upper arms are
 * level, the shoulders at the elbows' height over upright forearms (NSCA's
 * description of the bottom position); the hands `raise` degrees out as at
 * the top.
 */
function bottom(
  body: IAutoMovieMotionHumanBody,
  raise: number = standAbduction(body),
): IAutoMovieMotionHumanExerciseKey.IKey {
  const keyed: ReturnType<typeof prepareExerciseKeyFrom> =
    prepareExerciseKeyFrom(body);
  return prepareWorkoutPitchedPlank(
    body,
    body.measure.forearm,
    (pitch: number): IAutoMovieMotionHumanExerciseKey.IKey =>
      keyed(
        { pitch, neck: -25 },
        { toes: 70, shoulder: pitch - 60, raise, elbow: 100, wrist: -90 },
      ),
  );
}
