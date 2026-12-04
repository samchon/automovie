import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWorkoutHanging,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { createWorkoutStep } from "../phase/createWorkoutStep";
import { createWorkoutHeldPoseStep } from "../phase/createWorkoutHeldPoseStep";
import { WORKOUT_HANGING_SHOULDER_ANGLE } from "../apparatus/WORKOUT_HANGING_SHOULDER_ANGLE";
import { WORKOUT_HANGING_ELBOW_ANGLE } from "../apparatus/WORKOUT_HANGING_ELBOW_ANGLE";
import { prepareWorkoutHangKey } from "../apparatus/prepareWorkoutHangKey";
import { readWorkoutHangingGrip } from "../apparatus/readWorkoutHangingGrip";
import { createWorkoutHangingKind } from "../apparatus/createWorkoutHangingKind";

/**
 * Bar rows hold the mean of the two grip sockets. Provisional pull-up angles
 * follow NSCA's Essentials of Strength Training and Conditioning (4th ed.).
 * The swing is keyed and the chin-up alters elbow position.
 */
export const WORKOUT_HANGING_ROWS: Readonly<
  Record<
    IAutoMovieMotionHumanWorkoutHanging.Name,
    IAutoMovieMotionHumanWorkoutKind
  >
> = {
  /**
   * A dead hang, held 10 s.
   */
  deadHang: createWorkoutHangingKind(
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutHeldPoseStep(prepareWorkoutHangKey(body), 0, 10),
    ],
  ),

  /**
   * A pull-up: 1 s up, 1.5 s down (provisional).
   */
  pullUp: createWorkoutHangingKind(
    3,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(prepareWorkoutHangKey(body), 1.5, "lower", "hang"),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          {},
          { shoulder: 60, raise: 60, elbow: 140 },
        ),
        1,
        "pull",
        "top",
      ),
    ],
  ),

  /**
   * A chin-up: the elbows kept ahead of the trunk.
   */
  chinUp: createWorkoutHangingKind(
    3,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(prepareWorkoutHangKey(body), 1.5, "lower", "hang"),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          {},
          { shoulder: 100, raise: 5, elbow: 145 },
        ),
        1,
        "pull",
        "top",
      ),
    ],
  ),

  /**
   * A hanging knee raise: the thighs brought level.
   */
  kneeRaise: createWorkoutHangingKind(
    5,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(prepareWorkoutHangKey(body), 1, "lower", "hang"),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          {},
          {
            hip: 90,
            knee: 90,
            shoulder: WORKOUT_HANGING_SHOULDER_ANGLE,
            raise: readWorkoutHangingGrip(body),
            elbow: WORKOUT_HANGING_ELBOW_ANGLE,
          },
        ),
        1,
        "raise",
        "top",
      ),
    ],
  ),

  /**
   * A swing on the bar: the body pitched 25 degrees behind and ahead of the
   * hands (provisional).
   */
  barSwing: createWorkoutHangingKind(
    3,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(prepareWorkoutHangKey(body), 0.5, "pass", "under"),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: -25 },
          {
            hip: -15,
            shoulder: 165,
            raise: readWorkoutHangingGrip(body, 165),
            elbow: WORKOUT_HANGING_ELBOW_ANGLE,
          },
        ),
        0.5,
        "swingBack",
        "behind",
      ),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { pitch: 25 },
          {
            hip: 30,
            shoulder: 150,
            raise: readWorkoutHangingGrip(body, 150),
            elbow: WORKOUT_HANGING_ELBOW_ANGLE,
          },
        ),
        0.9,
        "swing",
        "ahead",
      ),
    ],
  ),
};
