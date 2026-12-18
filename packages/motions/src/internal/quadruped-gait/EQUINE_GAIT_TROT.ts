import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_WARMBLOOD } from "./EQUINE_GAIT_WARMBLOOD";

/**
 * The horse's trot.
 *
 * - `rows`: Robilliard, Pfau and Wilson 2007, J Exp Biol 210:187, Table 2. The
 *   diagonal pairs land together.
 * - `bob`: the withers' 92.2 mm range (Rhodin et al. 2022, Animals 12:3053,
 *   Table 3) over those horses' height. The paper's Icelandic horses rise 46.8
 *   mm at 1.41 m, so the share is the warmbloods' and not every breed's.
 * - `nod`: 5 degrees (Dunbar et al. 2008, J Exp Biol 211:3889, Table 1). Nose-down
 *   as the trunk sinks is a provisional reading of their text, which calls the
 *   pitch "so small as to be insignificant".
 * - `fold`: Back, Schamhardt and Barneveld 1996, Vet Q 18:79, Tables 1 and 2.
 * - `lift`: 13.8 cm fore and 10.8 cm hind on level ground (Brown et al. 2015,
 *   Equine Vet J, PMID 24593249) over those horses' 142.3 cm withers height
 *   (Clayton, Stubbs and Lavagnino 2015, Equine Vet J 47:113).
 */
export const EQUINE_GAIT_TROT: IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb> =
  {
    rows: [
      { speed: 2.0, stride: 0.649, deviation: 0.046, stance: 0.302 },
      { speed: 2.5, stride: 0.651, deviation: 0.043, stance: 0.328 },
      { speed: 3.0, stride: 0.637, deviation: 0.057, stance: 0.327 },
      { speed: 3.5, stride: 0.6, deviation: 0.039, stance: 0.259 },
      { speed: 4.0, stride: 0.569, deviation: 0.036, stance: 0.223 },
      { speed: 4.5, stride: 0.542, deviation: 0.036, stance: 0.206 },
      { speed: 5.0, stride: 0.511, deviation: 0.036, stance: 0.2 },
      { speed: 5.5, stride: 0.516, deviation: 0.039, stance: 0.18 },
      { speed: 6.0, stride: 0.5, deviation: 0.028, stance: 0.173 },
      { speed: 6.5, stride: 0.482, deviation: 0.013, stance: 0.158 },
    ],
    phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.5, rightHind: 0 },
    bob: 0.0922 / EQUINE_GAIT_WARMBLOOD,
    nod: { range: 5, timing: "bob" },
    fold: { fore: 90.8, hind: 55.4 },
    lift: { fore: 0.138 / 1.423, hind: 0.108 / 1.423 },
  };
