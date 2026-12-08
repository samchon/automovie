import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { prepareExerciseKeyMean } from "../../exercise-keys/prepareExerciseKeyMean";
import { prepareWorkoutKeyFrames } from "../../workout-planning/prepareWorkoutKeyFrames";
import { WORKOUT_FLOOR_PITCHED_BONES } from "./WORKOUT_FLOOR_PITCHED_BONES";

/**
 * Choose the plank key whose shoulders meet the requested height.
 *
 * Measure height in metres above the toe joints. The key reader takes pitch
 * in degrees.
 */
export function prepareWorkoutPitchedPlank(
  body: IAutoMovieMotionHumanBody,
  height: number,
  key: (pitch: number) => IAutoMovieMotionHumanExerciseKey.IKey,
): IAutoMovieMotionHumanExerciseKey.IKey {
  const read: ReturnType<typeof prepareWorkoutKeyFrames> =
    prepareWorkoutKeyFrames(body, WORKOUT_FLOOR_PITCHED_BONES);
  const arms: ReturnType<typeof prepareExerciseKeyMean> =
    prepareExerciseKeyMean(body, ["leftUpperArm", "rightUpperArm"]);
  const toes: ReturnType<typeof prepareExerciseKeyMean> =
    prepareExerciseKeyMean(body, ["leftToes", "rightToes"]);
  function above(pitch: number): number {
    const {
      posture: posed,
      bones,
    }: ReturnType<ReturnType<typeof prepareWorkoutKeyFrames>> = read(
      key(pitch),
    );
    return arms(posed, bones).y - toes(posed, bones).y;
  }
  let steep: number = 10;
  let level: number = 150;
  for (let i: number = 0; i < 20; i++) {
    const middle: number = (steep + level) / 2;
    if (above(middle) > height) steep = middle;
    else level = middle;
  }
  return key((steep + level) / 2);
}
