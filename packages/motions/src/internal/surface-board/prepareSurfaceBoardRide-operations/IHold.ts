import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";

import type { IFinger } from "./IFinger";

/**
 * One riding hand's hold: the limb it fills, its arm goal and its digits.
 */
export interface IHold {
  key: `${AutoMovieHumanSide}Arm`;
  arm: IAutoMovieHumanLimbGoal;
  fingers: IFinger[];
}
