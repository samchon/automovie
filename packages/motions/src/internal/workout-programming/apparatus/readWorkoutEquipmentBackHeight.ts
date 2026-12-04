import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { prepareHumanFloorRestHeight } from "../../../posture/internal/prepareHumanFloorRestHeight";
import { prepareExerciseKeyMean } from "../../exercise-keys/prepareExerciseKeyMean";
import { WORKOUT_EQUIPMENT_BACK_BONES } from "./WORKOUT_EQUIPMENT_BACK_BONES";
import { prepareWorkoutEquipmentFlatBack } from "./prepareWorkoutEquipmentFlatBack";

/**
 * Height of the keyed back above its floor support, used by raised equipment.
 */
export function readWorkoutEquipmentBackHeight(body: IAutoMovieMotionHumanBody): number {
  const lying: IAutoMovieMotionHumanPosture = prepareWorkoutEquipmentFlatBack(body);
  return (
    prepareHumanFloorRestHeight(body)(lying) +
    prepareExerciseKeyMean(body, WORKOUT_EQUIPMENT_BACK_BONES)(lying).y
  );
}
