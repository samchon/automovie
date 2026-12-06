import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { exerciseKeyStanding } from "../../exercise-keys/exerciseKeyStanding";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { createWorkoutStep } from "../phase/createWorkoutStep";
import { standingKind } from "./standingKind";

/**
 * Build a full turn on the ball of the left foot.
 *
 * `duration` is the length of either half-turn in seconds. `arms` supplies
 * the half-turn key.
 */
export function prepareWorkoutTurn(
  duration: number,
  arms: IAutoMovieMotionHumanExerciseKey.ILimb,
): IAutoMovieMotionHumanWorkoutKind {
  return standingKind(
    ["leftToes"],
    [{ part: "leftFoot", kind: "pivot" }],
    0,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(exerciseKeyStanding(body), 0, "reset", "stood"),
      createWorkoutStep(
        prepareExerciseKeyFrom(body)(
          { yaw: 180 },
          arms,
          {},
          { hip: 25, knee: 50 },
        ),
        duration,
        "turn",
        "half",
      ),
      createWorkoutStep(
        { ...exerciseKeyStanding(body), yaw: 360 },
        duration,
        "close",
        "full",
      ),
    ],
  );
}
