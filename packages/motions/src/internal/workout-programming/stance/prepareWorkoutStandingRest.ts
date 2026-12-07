import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { exerciseKeyStanding } from "../../exercise-keys/exerciseKeyStanding";
import { createWorkoutStep } from "../phase/createWorkoutStep";

/**
 * Prepare the recover-to-stood step of each repetition.
 *
 * Each read supplies the recovery duration in seconds.
 */
export function prepareWorkoutStandingRest(
  body: IAutoMovieMotionHumanBody,
): (duration: number) => IAutoMovieMotionHumanWorkoutKind.IStep {
  const standing: IAutoMovieMotionHumanExerciseKey.IKey =
    exerciseKeyStanding(body);
  return (duration: number): IAutoMovieMotionHumanWorkoutKind.IStep =>
    createWorkoutStep(standing, duration, "recover", "stood");
}
