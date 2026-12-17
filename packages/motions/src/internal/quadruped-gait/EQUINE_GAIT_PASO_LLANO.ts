import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_GAITED_SCALE } from "./EQUINE_GAIT_GAITED_SCALE";
import { EQUINE_GAIT_WALK } from "./EQUINE_GAIT_WALK";

/**
 * The Peruvian Paso's paso llano.
 *
 * "Laterally Coordinated Gaits in the Modern Horse (Equus ferus caballus)",
 * IntechOpen chapter 83285 (https://www.intechopen.com/chapters/83285), Table S2,
 * two horses: 2.93 m/s with a hind stance of 0.565 of the stride and the fore
 * 0.84 of it; 3.42 m/s, stride 0.57 s, hind 0.553 and fore 0.89. The first
 * horse's stride is the chapter's 0.58 s mean. The lateral advanced placement
 * 0.231 is the two horses' mean. No suspension. The carriage is the walk's.
 */
export const EQUINE_GAIT_PASO_LLANO: IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb> =
  {
    ...EQUINE_GAIT_WALK,
    rows: [
      {
        speed: 2.93 / EQUINE_GAIT_GAITED_SCALE,
        stride: 0.58 / EQUINE_GAIT_GAITED_SCALE,
        deviation: 0,
        stance: (0.58 * 0.565 * 0.84) / EQUINE_GAIT_GAITED_SCALE,
        hindStance: (0.58 * 0.565) / EQUINE_GAIT_GAITED_SCALE,
      },
      {
        speed: 3.42 / EQUINE_GAIT_GAITED_SCALE,
        stride: 0.57 / EQUINE_GAIT_GAITED_SCALE,
        deviation: 0,
        stance: (0.57 * 0.553 * 0.89) / EQUINE_GAIT_GAITED_SCALE,
        hindStance: (0.57 * 0.553) / EQUINE_GAIT_GAITED_SCALE,
      },
    ],
    phases: {
      leftFore: 0,
      rightFore: 0.5,
      leftHind: 1 - 0.231,
      rightHind: 0.5 - 0.231,
    },
  };
