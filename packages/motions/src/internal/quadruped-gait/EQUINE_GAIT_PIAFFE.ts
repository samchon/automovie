import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_DRESSAGE_SCALE } from "./EQUINE_GAIT_DRESSAGE_SCALE";
import { EQUINE_GAIT_TROT } from "./EQUINE_GAIT_TROT";

/**
 * The horse's piaffe, and the clock it shares with the passage.
 *
 * - Both strides: the means of four Grand Prix horses (Andersson 2020, SLU, Table
 *   1, https://stud.epsilon.slu.se/15818/): piaffe 1.11 s (SD 0.10) and 0.37 m,
 *   passage 1.09 s (SD 0.14) and 1.67 m. Speeds between the rows follow the
 *   transitions between the two.
 * - Piaffe stance: 0.60 s fore and 0.65 s hind (Clayton and Hobbs 2021, Animals
 *   11:436, Table 1, seven horses).
 * - Passage stance: derived from its 52 ms aerial phase (Clayton 1997, as Clayton
 *   and Hobbs 2019 report it, Animals 9:763,
 *   https://doi.org/10.3390/ani9100763): (1.09 - 2 x 0.052) / 2 = 0.493 s.
 * - `phases`: the diagonals land together, the limb phase 0.5 of the Olympic
 *   horses in Clayton 1997.
 * - `elevation`: the FEI guideline, as Clayton and Hobbs 2019 quote it, raises the
 *   fore toe level with the middle of the supporting fore cannon and the hind toe
 *   just above the fetlock.
 */
export const EQUINE_GAIT_PIAFFE: IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb> =
  {
    ...EQUINE_GAIT_TROT,
    rows: [
      {
        speed: 0.37 / 1.11 / EQUINE_GAIT_DRESSAGE_SCALE,
        stride: 1.11 / EQUINE_GAIT_DRESSAGE_SCALE,
        deviation: 0.1 / EQUINE_GAIT_DRESSAGE_SCALE,
        stance: 0.6 / EQUINE_GAIT_DRESSAGE_SCALE,
        hindStance: 0.65 / EQUINE_GAIT_DRESSAGE_SCALE,
      },
      {
        speed: 1.67 / 1.09 / EQUINE_GAIT_DRESSAGE_SCALE,
        stride: 1.09 / EQUINE_GAIT_DRESSAGE_SCALE,
        deviation: 0.14 / EQUINE_GAIT_DRESSAGE_SCALE,
        stance: 0.493 / EQUINE_GAIT_DRESSAGE_SCALE,
        hindStance: 0.493 / EQUINE_GAIT_DRESSAGE_SCALE,
      },
    ],
    elevation: { fore: 0.5, hind: 0 },
  };
