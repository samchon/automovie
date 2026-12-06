import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanWorkout,
} from "@automovie/interface";

import { WORKOUT_INTERRUPTS } from "./WORKOUT_INTERRUPTS";
import { WORKOUT_NAME } from "./WORKOUT_NAME";
import { planWorkout } from "./planWorkout";

/** The authored workout law shared by the sports vocabulary rows. */
export const WORKOUT_LAW: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWorkout.IParams> = {
  name: WORKOUT_NAME,
  interrupts: WORKOUT_INTERRUPTS,
  plan: planWorkout,
};
