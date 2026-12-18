import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_GAITED_SCALE } from "./EQUINE_GAIT_GAITED_SCALE";
import { EQUINE_GAIT_WALK } from "./EQUINE_GAIT_WALK";

/**
 * The Tennessee Walking Horse's running walk.
 *
 * "Laterally Coordinated Gaits in the Modern Horse (Equus ferus caballus)",
 * IntechOpen chapter 83285 (https://www.intechopen.com/chapters/83285): strides
 * of 0.75 to 0.68 s and hind duty factors of 0.58 to 0.52 over 2.7 to 4.5 m/s,
 * paired slow with long; the fore stance 0.91 of the hind's; a lateral advanced
 * placement of 0.222. No suspension. The carriage is the walk's.
 */
export const EQUINE_GAIT_RUNNING_WALK: IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb> =
  {
    ...EQUINE_GAIT_WALK,
    rows: [
      {
        speed: 2.7 / EQUINE_GAIT_GAITED_SCALE,
        stride: 0.75 / EQUINE_GAIT_GAITED_SCALE,
        deviation: 0,
        stance: (0.75 * 0.58 * 0.91) / EQUINE_GAIT_GAITED_SCALE,
        hindStance: (0.75 * 0.58) / EQUINE_GAIT_GAITED_SCALE,
      },
      {
        speed: 4.5 / EQUINE_GAIT_GAITED_SCALE,
        stride: 0.68 / EQUINE_GAIT_GAITED_SCALE,
        deviation: 0,
        stance: (0.68 * 0.52 * 0.91) / EQUINE_GAIT_GAITED_SCALE,
        hindStance: (0.68 * 0.52) / EQUINE_GAIT_GAITED_SCALE,
      },
    ],
    phases: {
      leftFore: 0,
      rightFore: 0.5,
      leftHind: 1 - 0.222,
      rightHind: 0.5 - 0.222,
    },
  };
