import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_TROT } from "./EQUINE_GAIT_TROT";

/**
 * The Icelandic horse's flying pace.
 *
 * The rows are the left fore and hind stance means, the stride period and its
 * spread of Robilliard, Pfau and Wilson 2007, J Exp Biol 210:187, Table 2. The
 * measured lateral pairs land nearly together, and the phases make them land
 * together. The bob, nod, fold and lift are the trot's, as authored proxies.
 */
export const EQUINE_GAIT_PACE: IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb> =
  {
    ...EQUINE_GAIT_TROT,
    phases: { leftFore: 0, rightFore: 0.5, leftHind: 0, rightHind: 0.5 },
    rows: [
      { speed: 7, stride: 0.444, deviation: 0.025, stance: 0.138, hindStance: 0.148 },
      { speed: 7.5, stride: 0.431, deviation: 0.029, stance: 0.132, hindStance: 0.147 },
      { speed: 8, stride: 0.426, deviation: 0.025, stance: 0.125, hindStance: 0.138 },
      { speed: 8.5, stride: 0.427, deviation: 0.023, stance: 0.128, hindStance: 0.131 },
      { speed: 9, stride: 0.399, deviation: 0.016, stance: 0.126, hindStance: 0.122 },
      { speed: 9.5, stride: 0.4, deviation: 0.014, stance: 0.114, hindStance: 0.121 },
      { speed: 10, stride: 0.389, deviation: 0.008, stance: 0.113, hindStance: 0.125 },
      { speed: 10.5, stride: 0.386, deviation: 0.021, stance: 0.11, hindStance: 0.117 },
    ],
  };
