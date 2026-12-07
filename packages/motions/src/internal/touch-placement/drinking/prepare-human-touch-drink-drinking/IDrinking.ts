import type {
  IAutoMovieMotionHumanDrinkingArm,
  IAutoMovieMotionHumanTouchDrink,
} from "@automovie/interface";

import { humanDrinkingArmRefused } from "../humanDrinkingArmRefused";

/**
 * One side's search: what it drinks with, or the refusal, and the nearest arm
 * of the sides tried so far.
 */
export interface IDrinking {
  drink: IAutoMovieMotionHumanTouchDrink.IDrink | undefined;
  nearest: IAutoMovieMotionHumanDrinkingArm.INearest | undefined;
  refused: ReturnType<typeof humanDrinkingArmRefused> | undefined;
}
