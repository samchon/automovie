import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_WALK } from "./EQUINE_GAIT_WALK";

/**
 * The Icelandic horse's tölt.
 *
 * The rows are the left fore and hind stance means, the stride period and its
 * spread of Robilliard, Pfau and Wilson 2007, J Exp Biol 210:187, Table 2. The
 * even four-beat phases are authored after the footfall order of its Table 1.
 * The bob, nod, fold and lift are the walk's, as authored proxies.
 */
export const EQUINE_GAIT_TOLT: IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb> =
  {
    ...EQUINE_GAIT_WALK,
    rows: [
      { speed: 1.5, stride: 0.659, deviation: 0.085, stance: 0.295, hindStance: 0.326 },
      { speed: 2, stride: 0.587, deviation: 0.071, stance: 0.262, hindStance: 0.285 },
      { speed: 2.5, stride: 0.583, deviation: 0.074, stance: 0.264, hindStance: 0.317 },
      { speed: 3, stride: 0.571, deviation: 0.048, stance: 0.254, hindStance: 0.285 },
      { speed: 3.5, stride: 0.538, deviation: 0.032, stance: 0.225, hindStance: 0.253 },
      { speed: 4, stride: 0.524, deviation: 0.028, stance: 0.21, hindStance: 0.229 },
      { speed: 4.5, stride: 0.501, deviation: 0.028, stance: 0.194, hindStance: 0.207 },
      { speed: 5, stride: 0.486, deviation: 0.021, stance: 0.184, hindStance: 0.194 },
      { speed: 5.5, stride: 0.479, deviation: 0.024, stance: 0.168, hindStance: 0.186 },
      { speed: 6, stride: 0.468, deviation: 0.018, stance: 0.157, hindStance: 0.181 },
      { speed: 6.5, stride: 0.449, deviation: 0.024, stance: 0.138, hindStance: 0.158 },
      { speed: 7.5, stride: 0.422, deviation: 0.01, stance: 0.119, hindStance: 0.139 },
    ],
  };
