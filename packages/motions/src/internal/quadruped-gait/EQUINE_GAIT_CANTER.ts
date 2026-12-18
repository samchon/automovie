import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_TROT } from "./EQUINE_GAIT_TROT";

/**
 * The horse's canter on the left lead.
 *
 * - `rows`: Robilliard, Pfau and Wilson 2007, J Exp Biol 210:187, Table 3.
 * - `phases`: right hind, then right fore with left hind, then left fore (its
 *   Table 4: fore ratio 0.73, hind ratio 0.32).
 * - `nod`: 10 degrees, nose-up from the leading forelimb's touchdown (Dunbar et
 *   al. 2008, J Exp Biol 211:3889, Table 1).
 * - The bob, fold and lift are the trot's. No measured value was found.
 */
export const EQUINE_GAIT_CANTER: IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb> =
  {
    ...EQUINE_GAIT_TROT,
    rows: [
      { speed: 4.0, stride: 0.454, deviation: 0, stance: 0.167 },
      { speed: 5.0, stride: 0.496, deviation: 0.024, stance: 0.172 },
      { speed: 8.0, stride: 0.431, deviation: 0.008, stance: 0.132 },
      { speed: 8.5, stride: 0.417, deviation: 0.021, stance: 0.127 },
    ],
    phases: { leftFore: 0, rightFore: 0.73, leftHind: 0.73, rightHind: 0.41 },
    nod: { range: 10, timing: "lead" },
  };
