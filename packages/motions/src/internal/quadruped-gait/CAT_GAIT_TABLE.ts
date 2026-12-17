import type {
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_FOLLOW } from "./EQUINE_GAIT_FOLLOW";
import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";
import { QUADRUPED_GAIT_LIMBS } from "./QUADRUPED_GAIT_LIMBS";

/**
 * An adult domestic cat's level walk at one measured speed.
 *
 * - **Clock**: Verdugo et al. 2013, doi:10.1186/1746-6148-9-129, Table 3, males
 *   at a mean of 0.63 m/s. Fore stride 0.80 ± 0.09 s, fore stance 59.51% and
 *   hind stance 54.87% of it.
 * - **Phases**: Audet et al. 2026, doi:10.1152/jn.00240.2026, fore contact
 *   20.60% of a cycle after the hind contact on the same side. The two sides are
 *   taken half a cycle apart.
 *
 * Speeds and times stay absolute. The fold, lift, bob and follow are the
 * horse's, and the zero nod states no head motion rather than a measurement.
 */
export const CAT_GAIT_TABLE: IAutoMovieGaitTable<
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb
> = {
  limbs: QUADRUPED_GAIT_LIMBS,
  order: ["walk"],
  gaits: {
    walk: {
      ...EQUINE_GAIT_TABLE.gaits.walk!,
      nod: { range: 0, timing: "support" },
      phases: {
        leftFore: 0,
        rightFore: 0.5,
        leftHind: 1 - 0.206,
        rightHind: 0.5 - 0.206,
      },
      rows: [
        {
          speed: 0.63,
          stride: 0.8,
          deviation: 0.09,
          stance: 0.8 * 0.5951,
          hindStance: 0.8 * 0.5487,
        },
      ],
    },
  },
  // The default height for a query: Poradowski et al. 2024, doi:10.3390/vetsci11110522.
  reference: 0.2709,
  scaling: "absolute",
  hysteresis: 0,
  follow: EQUINE_GAIT_FOLLOW,
};
