import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWorkoutGym,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import "../../exercise-keys";
import { createWorkoutStep } from "../phase/createWorkoutStep";
import { createWorkoutHeldPoseStep } from "../phase/createWorkoutHeldPoseStep";
import { standingKind } from "../stance/standingKind";
import { WORKOUT_STANDING_FEET } from "../stance/WORKOUT_STANDING_FEET";
import { WORKOUT_STANDING_ANKLES } from "../stance/WORKOUT_STANDING_ANKLES";
import { prepareWorkoutStandingRest } from "../stance/prepareWorkoutStandingRest";
import { prepareWorkoutStride } from "../stance/prepareWorkoutStride";
import { prepareWorkoutGymKey } from "../apparatus/prepareWorkoutGymKey";
import { prepareWorkoutGymSquat } from "../apparatus/prepareWorkoutGymSquat";
import { createWorkoutGymPair } from "../apparatus/createWorkoutGymPair";

/**
 * Provisional free-weight rows follow NSCA's Essentials of Strength Training
 * and Conditioning (4th ed.). Snatch and clean-and-jerk staging follows IWF
 * definitions. The continuous turnover path follows Nagao and Yamashita
 * (doi:10.1371/journal.pone.0263224, Figure 3).
 */
export const WORKOUT_GYM_ROWS: Readonly<
  Record<
    IAutoMovieMotionHumanWorkoutGym.Name,
    IAutoMovieMotionHumanWorkoutKind
  >
> = {
  /**
   * A bent-over row: the trunk held at 60 degrees, the elbows drawn back past
   * it.
   */
  bentOverRow: createWorkoutGymPair(
    5,
    [
      prepareWorkoutGymSquat(60, 20, 8, { shoulder: 60, raise: 0, elbow: 3 }),
      1.2,
      "lower",
      "hang",
    ],
    [
      prepareWorkoutGymSquat(60, 20, 8, {
        shoulder: 15,
        raise: 10,
        elbow: 110,
      }),
      0.9,
      "row",
      "top",
    ],
  ),

  /**
   * A curl: the elbows bent from straight to full, the upper arms still.
   */
  curl: createWorkoutGymPair(
    5,
    [
      prepareWorkoutGymKey({}, { raise: 5, elbow: 5, twist: 0 }),
      1.2,
      "lower",
      "down",
    ],
    [prepareWorkoutGymKey({}, { raise: 5, elbow: 140 }), 0.9, "curl", "top"],
  ),

  /**
   * An overhead triceps extension: the upper arms beside the head, the elbows
   * straightened.
   */
  tricepsExtension: createWorkoutGymPair(
    5,
    [
      prepareWorkoutGymKey({}, { shoulder: 172, raise: 0, elbow: 135 }),
      1.2,
      "lower",
      "bottom",
    ],
    [
      prepareWorkoutGymKey({}, { shoulder: 172, raise: 0, elbow: 5 }),
      0.9,
      "extend",
      "lockout",
    ],
  ),

  /**
   * A lateral raise: the arms lifted out to the shoulders' height.
   */
  lateralRaise: createWorkoutGymPair(
    5,
    [prepareWorkoutGymKey({}, { raise: 8, elbow: 10 }), 1.2, "lower", "down"],
    [prepareWorkoutGymKey({}, { raise: 88, elbow: 10 }), 0.9, "raise", "top"],
  ),

  /**
   * A front raise: the arms lifted forward to the shoulders' height.
   */
  frontRaise: createWorkoutGymPair(
    5,
    [prepareWorkoutGymKey({}, { raise: 3, elbow: 5 }), 1.2, "lower", "down"],
    [
      prepareWorkoutGymKey({}, { shoulder: 88, raise: 3, elbow: 5 }),
      0.9,
      "raise",
      "top",
    ],
  ),

  /**
   * A shrug: the shoulder girdles lifted 20 degrees toward the ears and
   * lowered, the arms hanging (provisional).
   */
  shrug: createWorkoutGymPair(
    8,
    [prepareWorkoutGymKey({}, { elbow: 5 }), 0.8, "lower", "down"],
    [prepareWorkoutGymKey({}, { elbow: 5, shrug: 20 }), 0.6, "shrug", "top"],
  ),

  /**
   * A calf raise: both heels lifted over the toes' joints, which stay.
   */
  calfRaise: standingKind(
    ["leftToes", "rightToes"],
    WORKOUT_STANDING_FEET,
    0,
    8,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      prepareWorkoutStandingRest(body)(0.8),
      createWorkoutStep(
        prepareWorkoutGymKey({}, { ankle: -30, toes: 30 })(body),
        0.6,
        "raise",
        "top",
        0.3,
      ),
    ],
    false,
    true,
  ),

  /**
   * A front squat: the hands at the shoulders with the elbows high, the trunk
   * more upright than a back squat's.
   */
  frontSquat: createWorkoutGymPair(
    5,
    [
      prepareWorkoutGymKey({}, { shoulder: 85, raise: 5, elbow: 145 }),
      1.2,
      "rise",
      "top",
    ],
    [
      prepareWorkoutGymSquat(20, 120, 35, {
        shoulder: 85,
        raise: 5,
        elbow: 145,
      }),
      1.8,
      "lower",
      "bottom",
    ],
  ),

  /**
   * A goblet squat: both hands before the chest.
   */
  gobletSquat: createWorkoutGymPair(
    5,
    [
      prepareWorkoutGymKey({}, { shoulder: 35, raise: 5, elbow: 135 }),
      1.2,
      "rise",
      "top",
    ],
    [
      prepareWorkoutGymSquat(25, 120, 33, {
        shoulder: 35,
        raise: 5,
        elbow: 135,
      }),
      1.8,
      "lower",
      "bottom",
    ],
  ),

  /**
   * A split squat: a split stance lowered and raised, the feet where the
   * stance put them.
   */
  splitSquat: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    1.2,
    5,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(
        prepareWorkoutStride(body, 22, {}, { elbow: 20 }),
        1,
        "rise",
        "top",
      ),
      createWorkoutStep(
        prepareWorkoutStride(body, 40, {}, { elbow: 20 }),
        1.5,
        "lower",
        "bottom",
      ),
    ],
    false,
    true,
  ),

  /**
   * A wall sit: the thighs level over upright shanks, the trunk upright, held
   * 30 s.
   */
  wallSit: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    1.5,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(
        prepareWorkoutGymSquat(0, 90, 0, { elbow: 10 })(body),
        0,
        30,
      ),
    ],
  ),

  /**
   * A Romanian deadlift: a hinge to 60 degrees over soft knees, the arms
   * hanging.
   */
  romanianDeadlift: {
    midfoot: true,
    ...createWorkoutGymPair(
      5,
      [prepareWorkoutGymKey({}, { elbow: 3 }), 1.2, "rise", "top"],
      [
        prepareWorkoutGymSquat(60, 15, 5, { shoulder: 60, raise: 0, elbow: 3 }),
        1.8,
        "lower",
        "bottom",
      ],
    ),
  },

  /**
   * A good morning: the same hinge with the hands behind the head.
   */
  goodMorning: createWorkoutGymPair(
    5,
    [
      prepareWorkoutGymKey({}, { shoulder: 20, raise: 80, elbow: 140 }),
      1.2,
      "rise",
      "top",
    ],
    [
      prepareWorkoutGymSquat(65, 15, 5, {
        shoulder: 20,
        raise: 80,
        elbow: 140,
      }),
      1.8,
      "lower",
      "bottom",
    ],
  ),

  /**
   * A power clean with the pull, catch and standing rack on separate events.
   */
  powerClean: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    1,
    1,
    clean,
  ),

  /**
   * A clean followed by a squat jerk. The IWF separates the rack and standing
   * recovery from the dip, drive and overhead receive; the squat receive
   * follows the shape compared with the lunge-style jerk in PMID 39337870.
   * The transition durations are authored staging values.
   */
  cleanAndJerk: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    1,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      ...clean(body),
      createWorkoutStep(
        prepareWorkoutGymSquat(5, 32, 13, {
          shoulder: 85,
          raise: 5,
          elbow: 145,
        })(body),
        0.3,
        "dip",
        "jerkDip",
      ),
      createWorkoutStep(
        prepareWorkoutGymKey({}, { shoulder: 135, raise: 12, elbow: 65 })(body),
        0.18,
        "drive",
        "jerkDrive",
      ),
      createWorkoutStep(
        prepareWorkoutGymSquat(10, 100, 28, {
          shoulder: 167,
          raise: 15,
          elbow: 3,
        })(body),
        0.28,
        "receive",
        "jerkCatch",
        0.15,
      ),
      createWorkoutStep(
        prepareWorkoutGymKey({}, { shoulder: 170, raise: 15, elbow: 3 })(body),
        0.85,
        "standOverhead",
        "jerkOverhead",
        0.5,
      ),
      createWorkoutStep(
        prepareWorkoutGymKey({}, { shoulder: 85, raise: 5, elbow: 145 })(body),
        0.6,
        "lowerToRack",
        "resetRack",
      ),
    ],
  ),

  /**
   * A snatch as its positions: the wide start, the full extension, the catch
   * in an overhead squat, and standing up under the locked arms.
   */
  snatch: standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    1,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(
        prepareWorkoutGymSquat(60, 85, 28, {
          shoulder: 60,
          raise: 30,
          elbow: 3,
        })(body),
        1,
        "set",
        "start",
        0.3,
      ),
      createWorkoutStep(
        prepareWorkoutGymKey(
          { pitch: -5 },
          { hip: -5, ankle: -15, raise: 30, elbow: 3 },
        )(body),
        0.45,
        "pull",
        "extension",
      ),
      createWorkoutStep(
        prepareWorkoutGymSquat(15, 115, 32, {
          shoulder: 165,
          raise: 30,
          elbow: 3,
        })(body),
        0.35,
        "turnOver",
        "catch",
        0.3,
      ),
      createWorkoutStep(
        prepareWorkoutGymKey({}, { shoulder: 172, raise: 30, elbow: 3 })(body),
        1,
        "recover",
        "overhead",
        0.5,
      ),
    ],
  ),
};

/**
 * The clean's shared pull, receiving support and rack.
 */
function clean(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanWorkoutKind.IStep[] {
  return [
    createWorkoutStep(
      prepareWorkoutGymSquat(65, 75, 25, { shoulder: 65, raise: 0, elbow: 3 })(
        body,
      ),
      1,
      "set",
      "start",
      0.3,
    ),
    createWorkoutStep(
      prepareWorkoutGymKey(
        { pitch: -5 },
        { hip: -5, ankle: -15, elbow: 3 },
      )(body),
      0.45,
      "pull",
      "extension",
    ),
    createWorkoutStep(
      prepareWorkoutGymSquat(10, 55, 18, {
        shoulder: 85,
        raise: 5,
        elbow: 145,
      })(body),
      0.3,
      "turnOver",
      "catch",
      0.2,
    ),
    createWorkoutStep(
      prepareWorkoutGymKey({}, { shoulder: 85, raise: 5, elbow: 145 })(body),
      0.8,
      "recover",
      "rack",
      0.5,
    ),
  ];
}
