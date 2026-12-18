import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_GAITED_SCALE } from "./EQUINE_GAIT_GAITED_SCALE";
import { EQUINE_GAIT_WALK } from "./EQUINE_GAIT_WALK";

/**
 * The Missouri Fox Trotter's fox trot.
 *
 * "Laterally Coordinated Gaits in the Modern Horse (Equus ferus caballus)",
 * IntechOpen chapter 83285 (https://www.intechopen.com/chapters/83285), Table S7
 * and discussion: stride 0.62 s and fore-to-hind stance 0.86 over 3.0 to 3.7
 * m/s; a lateral advanced placement of 0.384, in diagonal couplets. The hind duty
 * factor 0.623 is derived from the supports' mean limb count, 2 x 0.628 diagonal
 * + 3 x 0.344 tripedal + 1 x 0.028 single, which is twice the sum of the fore and
 * hind duty factors. The carriage is the walk's.
 */
export const EQUINE_GAIT_FOX_TROT: IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb> =
  {
    ...EQUINE_GAIT_WALK,
    rows: [
      {
        speed: 3.0 / EQUINE_GAIT_GAITED_SCALE,
        stride: 0.62 / EQUINE_GAIT_GAITED_SCALE,
        deviation: 0,
        stance: (0.62 * 0.623 * 0.86) / EQUINE_GAIT_GAITED_SCALE,
        hindStance: (0.62 * 0.623) / EQUINE_GAIT_GAITED_SCALE,
      },
      {
        speed: 3.7 / EQUINE_GAIT_GAITED_SCALE,
        stride: 0.62 / EQUINE_GAIT_GAITED_SCALE,
        deviation: 0,
        stance: (0.62 * 0.623 * 0.86) / EQUINE_GAIT_GAITED_SCALE,
        hindStance: (0.62 * 0.623) / EQUINE_GAIT_GAITED_SCALE,
      },
    ],
    phases: {
      leftFore: 0,
      rightFore: 0.5,
      leftHind: 1 - 0.384,
      rightHind: 0.5 - 0.384,
    },
  };
