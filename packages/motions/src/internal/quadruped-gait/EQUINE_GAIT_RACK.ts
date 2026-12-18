import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_GAITED_SCALE } from "./EQUINE_GAIT_GAITED_SCALE";
import { EQUINE_GAIT_WALK } from "./EQUINE_GAIT_WALK";

/**
 * The racking horse's fast rack.
 *
 * "Laterally Coordinated Gaits in the Modern Horse (Equus ferus caballus)",
 * IntechOpen chapter 83285 (https://www.intechopen.com/chapters/83285): the mean
 * stride 0.53 s, hind duty factor 0.48 and fore-to-hind stance 0.93, at both ends
 * of 3.9 to 7.6 m/s as a provisional pairing; a lateral advanced placement of
 * 0.212. The carriage is the walk's.
 */
export const EQUINE_GAIT_RACK: IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb> =
  {
    ...EQUINE_GAIT_WALK,
    rows: [
      {
        speed: 3.9 / EQUINE_GAIT_GAITED_SCALE,
        stride: 0.53 / EQUINE_GAIT_GAITED_SCALE,
        deviation: 0,
        stance: (0.53 * 0.48 * 0.93) / EQUINE_GAIT_GAITED_SCALE,
        hindStance: (0.53 * 0.48) / EQUINE_GAIT_GAITED_SCALE,
      },
      {
        speed: 7.6 / EQUINE_GAIT_GAITED_SCALE,
        stride: 0.53 / EQUINE_GAIT_GAITED_SCALE,
        deviation: 0,
        stance: (0.53 * 0.48 * 0.93) / EQUINE_GAIT_GAITED_SCALE,
        hindStance: (0.53 * 0.48) / EQUINE_GAIT_GAITED_SCALE,
      },
    ],
    phases: {
      leftFore: 0,
      rightFore: 0.5,
      leftHind: 1 - 0.212,
      rightHind: 0.5 - 0.212,
    },
  };
