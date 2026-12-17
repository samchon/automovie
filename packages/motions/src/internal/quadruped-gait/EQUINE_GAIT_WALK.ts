import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_WARMBLOOD } from "./EQUINE_GAIT_WARMBLOOD";

/**
 * The horse's walk.
 *
 * - `rows`: Robilliard, Pfau and Wilson 2007, J Exp Biol 210:187, Table 2
 *   (https://journals.biologists.com/jeb/article/210/2/187/17107/Gait-characterisation-and-classification-in-horses).
 * - `phases`: the lateral sequence with each pair half a stride apart (its Table
 *   4: ratios 0.50). The quarter-stride lag from a hind hoof to the fore hoof of
 *   its side is the even four-beat walk's, which the paper does not give.
 * - `bob`: the withers' 33.4 mm range (Rhodin et al. 2022, Animals 12:3053,
 *   Table 2) over those horses' height.
 * - `nod`: 9 degrees, nose-up in the latter part of each forelimb's support
 *   (Dunbar et al. 2008, J Exp Biol 211:3889, Table 1,
 *   https://pmc.ncbi.nlm.nih.gov/articles/PMC2768006).
 * - `fold`: the carpus and hock ranges of Back, Schamhardt and Barneveld 1996,
 *   Vet Q 18:79, Tables 1 and 2
 *   (https://www.tandfonline.com/doi/pdf/10.1080/01652176.1996.9694699).
 * - `lift`: an authored estimate. No level-ground walk hoof height was found.
 */
export const EQUINE_GAIT_WALK: IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb> =
  {
    rows: [
      { speed: 1.0, stride: 1.121, deviation: 0.12, stance: 0.733 },
      { speed: 1.5, stride: 0.904, deviation: 0.079, stance: 0.54 },
      { speed: 2.0, stride: 0.887, deviation: 0.077, stance: 0.526 },
      { speed: 2.5, stride: 0.714, deviation: 0.113, stance: 0.384 },
      { speed: 3.0, stride: 0.654, deviation: 0.106, stance: 0.307 },
    ],
    phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 },
    bob: 0.0334 / EQUINE_GAIT_WARMBLOOD,
    nod: { range: 9, timing: "support" },
    fold: { fore: 68.7, hind: 35.6 },
    lift: { fore: 0.03, hind: 0.03 },
  };
