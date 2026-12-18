import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_CANTER } from "./EQUINE_GAIT_CANTER";

/**
 * The horse's transverse gallop on the left lead.
 *
 * - `rows`: Robilliard, Pfau and Wilson 2007, J Exp Biol 210:187, Table 3.
 * - `phases`: right hind, left hind, right fore, left fore (its Table 4: fore
 *   ratio 0.78, hind ratio 0.29). The lag from the hind pair to the fore pair is
 *   an estimate: the right hind lands 0.05 of a stride after the left fore lifts
 *   off at the longest measured duty factor, 0.37.
 * - The nod is the canter's, and the bob, fold and lift are the trot's. No
 *   measured value was found.
 */
export const EQUINE_GAIT_GALLOP: IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb> =
  {
    ...EQUINE_GAIT_CANTER,
    rows: [
      { speed: 5.0, stride: 0.472, deviation: 0.021, stance: 0.176 },
      { speed: 8.0, stride: 0.393, deviation: 0.012, stance: 0.136 },
    ],
    phases: { leftFore: 0, rightFore: 0.78, leftHind: 0.71, rightHind: 0.42 },
  };
