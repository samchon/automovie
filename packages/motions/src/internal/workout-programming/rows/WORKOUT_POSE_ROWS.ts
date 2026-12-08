import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWorkoutKind,
  IAutoMovieMotionHumanWorkoutPoses,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { karateBlockChamber } from "../../workout-planning/karateBlockChamber";
import { createWorkoutHeldPoseStep } from "../phase/createWorkoutHeldPoseStep";
import { createWorkoutStep } from "../phase/createWorkoutStep";
import { WORKOUT_STANDING_ANKLES } from "../stance/WORKOUT_STANDING_ANKLES";
import { WORKOUT_STANDING_FEET } from "../stance/WORKOUT_STANDING_FEET";
import { WORKOUT_STANDING_LEFT_FOOT } from "../stance/WORKOUT_STANDING_LEFT_FOOT";
import { prepareWorkoutStandingRest } from "../stance/prepareWorkoutStandingRest";
import { prepareWorkoutStride } from "../stance/prepareWorkoutStride";
import { prepareWorkoutTurn } from "../stance/prepareWorkoutTurn";
import { readWorkoutStraightStanceAngle } from "../stance/readWorkoutStraightStanceAngle";
import { standingKind } from "../stance/standingKind";

/**
 * Standing pose, sport and dance rows. Stretches follow ACSM's Guidelines
 * (11th ed.), yoga follows Iyengar's Light on Yoga, and stance and blocks
 * follow Nakayama's Dynamic Karate. Split and straddle angles depend on the
 * body's leg proportions.
 */
export const WORKOUT_POSE_ROWS: Readonly<
  Record<
    IAutoMovieMotionHumanWorkoutPoses.Name,
    IAutoMovieMotionHumanWorkoutKind
  >
> = {
  /**
   * A standing calf stretch: the left leg back and straight with its heel
   * down, the hands forward, held 20 s.
   */
  calfStretch: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    1.5,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(
        prepareWorkoutStride(
          body,
          25,
          { pitch: 10 },
          { shoulder: 80, elbow: 20 },
        ),
        0,
        20,
      ),
    ],
    false,
    true,
  ),

  /**
   * A chest stretch: both straight arms opened behind the line of the
   * shoulders, held 20 s.
   */
  chestStretch: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    1.5,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(
        prepareExerciseKeyFrom(body)(
          { chest: [-10, 0, 0] },
          { shoulder: -15, raise: 90, elbow: 3 },
        ),
        0,
        20,
      ),
    ],
  ),

  /**
   * A triceps stretch: the right elbow overhead and bent, the left hand
   * brought to it, held 20 s.
   */
  tricepsStretch: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    1.5,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(
        prepareExerciseKeyFrom(body)(
          {},
          {},
          { shoulder: 150, raise: 0, elbow: 100 },
          { shoulder: 170, raise: 0, elbow: 140 },
        ),
        0,
        20,
      ),
    ],
  ),

  /**
   * A lunge with a twist, in place: a split stance with the trunk turned over
   * the front leg, alternating.
   */
  lungeTwist: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    0,
    4,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      prepareWorkoutStandingRest(body)(1),
      createWorkoutStep(
        prepareWorkoutStride(
          body,
          35,
          { spine: [0, 0, -30], chest: [0, 0, -25] },
          { shoulder: 80, elbow: 10 },
        ),
        1,
        "lunge",
        "twist",
        0.5,
      ),
    ],
    true,
    true,
  ),

  /**
   * Warrior I of yoga: a split stance with the arms overhead, held 15 s.
   */
  warriorOne: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    2,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(
        prepareWorkoutStride(body, 40, {}, { shoulder: 175, elbow: 3 }),
        0,
        15,
      ),
    ],
    false,
    true,
  ),

  /**
   * The triangle of yoga: a straddle with the trunk bent to the side and the
   * arms in one line, held 15 s.
   */
  triangle: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    2,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(
        prepareExerciseKeyFrom(body)(
          { spine: [0, 25, 0], chest: [0, 20, 0] },
          { spread: 30, raise: 90, elbow: 3 },
        ),
        0,
        15,
      ),
    ],
    false,
    true,
  ),

  /**
   * Warrior II of yoga: a straddle with the right thigh turned out and bent
   * 60 degrees over an upright shank, the arms level to the sides, held 15 s;
   * the straight leg's spread is solved so both feet stand.
   */
  warriorTwo: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    2,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(
        prepareExerciseKeyFrom(body)(
          {},
          { raise: 90, elbow: 3 },
          { spread: readWorkoutStraightStanceAngle(body, 60) },
          { spread: 60, turn: 90, knee: 60 },
        ),
        0,
        15,
      ),
    ],
    false,
    true,
  ),

  /**
   * The standing half of a sun salutation: the arms raised, the trunk folded
   * over the legs, lifted half way with a flat back, folded again and raised;
   * the plank, the cobra and the dog that complete the flow are their own
   * rows.
   */
  sunSalutation: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    0,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      prepareWorkoutStandingRest(body)(1.5),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { neck: -15 },
          { shoulder: 175, raise: 0, elbow: 3 },
        ),
        1.5,
        "raise",
        "armsUp",
        0.5,
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 100, neck: 20 },
          { hip: 100, shoulder: 100, raise: 0, elbow: 3 },
        ),
        2,
        "fold",
        "folded",
        1,
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 70, neck: -20 },
          { hip: 70, shoulder: 45, raise: 0, elbow: 3 },
        ),
        1.2,
        "lift",
        "halfLift",
        0.5,
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 100, neck: 20 },
          { hip: 100, shoulder: 100, raise: 0, elbow: 3 },
        ),
        1.2,
        "foldAgain",
        "foldedAgain",
        0.5,
      ),
    ],
  ),

  /**
   * Karate's front stance (zenkutsu-dachi): a split stance with the fists at
   * the hips, held 3 s.
   */
  frontStance: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    1,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(
        prepareWorkoutStride(body, 30, {}, { shoulder: -10, elbow: 90 }),
        0,
        3,
      ),
    ],
    false,
    true,
  ),

  /**
   * Karate's low block (gedan-barai) with the right arm.
   */
  lowBlock: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    0.4,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(karateBlockChamber(body), 0.3, "chamber", "chambered"),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          {},
          { shoulder: -10, elbow: 90 },
          {},
          { shoulder: 30, raise: 10, elbow: 10 },
        ),
        0.2,
        "block",
        "blocked",
        0.3,
      ),
    ],
  ),

  /**
   * Karate's rising block (age-uke) with the right arm.
   */
  risingBlock: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    0.4,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(karateBlockChamber(body), 0.3, "chamber", "chambered"),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          {},
          { shoulder: -10, elbow: 90 },
          {},
          { shoulder: 100, raise: 30, elbow: 100 },
        ),
        0.2,
        "block",
        "blocked",
        0.3,
      ),
    ],
  ),

  /**
   * A football header: the trunk drawn back and snapped forward through the
   * ball.
   */
  header: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    0,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      prepareWorkoutStandingRest(body)(0.3),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: -12, neck: -10 },
          { hip: -12, raise: 25, elbow: 40 },
        ),
        0.3,
        "load",
        "loaded",
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 15, neck: 15 },
          { hip: 15, raise: 25, elbow: 40 },
        ),
        0.12,
        "snap",
        "contact",
      ),
    ],
  ),

  /**
   * A chest trap: the trunk leaned back under the ball with the arms out.
   */
  chestTrap: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    0,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      prepareWorkoutStandingRest(body)(0.4),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: -12, chest: [-8, 0, 0] },
          { hip: -12, raise: 50, elbow: 30 },
        ),
        0.3,
        "open",
        "contact",
        0.2,
      ),
    ],
  ),

  /**
   * A thigh trap: the right thigh raised under the ball over the standing
   * left foot.
   */
  thighTrap: standingKind(
    ["leftFoot"],
    WORKOUT_STANDING_LEFT_FOOT,
    0,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      prepareWorkoutStandingRest(body)(0.4),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)({}, { raise: 30 }, {}, { hip: 70, knee: 80 }),
        0.3,
        "lift",
        "contact",
        0.2,
      ),
    ],
  ),

  /**
   * A dancer's full turn on the left foot.
   */
  spin: prepareWorkoutTurn(0.4, { raise: 30, elbow: 60 }),

  /**
   * The follower's underarm turn: a full turn under the raised right hand.
   */
  underarmTurn: prepareWorkoutTurn(0.6, { raise: 20, elbow: 40 }),

  /**
   * One turn of a hammer or discus thrower, the arms long ahead; the release
   * is a throw after it.
   */
  hammerTurn: prepareWorkoutTurn(0.5, { shoulder: 80, raise: 0, elbow: 3 }),

  /**
   * A ballroom closed hold: the left hand out at the shoulder's height, the
   * right arm round the partner, held 5 s.
   */
  closedHold: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    1,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(
        prepareExerciseKeyFrom(body)(
          {},
          {},
          { shoulder: 60, raise: 70, elbow: 80 },
          { shoulder: 70, raise: 30, elbow: 85 },
        ),
        0,
        5,
      ),
    ],
  ),
};
