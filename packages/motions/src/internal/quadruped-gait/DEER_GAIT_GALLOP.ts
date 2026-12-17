import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";

/**
 * A deer's rotary gallop on the left fore lead.
 *
 * - **Gait**: Biancardi 2012, "Biomechanics of terrestrial locomotion:
 *   asymmetric octopedal and quadrupedal gaits", PhD thesis, Università degli
 *   Studi di Milano, hdl:2434/169145, p. 71 and p. 95: deer gallop in the rotary
 *   pattern at any speed, the sika, red, roe and fallow deer among them.
 * - **Phases**: its Table 4.10, p. 89, roe deer: fore lag 15.3%, hind lag -8.8%
 *   and pair lag 60.3% of the stride. The right fore lands first, the left 15.3%
 *   later, the right hind at 60.3% and the left hind 8.8% before it. The table's
 *   own column of the mean phase from a hind foot to the fore foot on its side,
 *   0.52, fixes the pair lag to feet of one side.
 * - **Stance**: the same row, a mean duty factor of 0.24 and a fore to hind ratio
 *   of 0.88.
 * - **Clock**: Muybridge 1899, "Animals in Motion", series 58, p. 195: a wapiti's
 *   rotary gallop, 4.35 m in about 0.40 s. No spread was reported, so 0 is
 *   authored.
 *
 * The change sits at the one measured speed, which is authored. The fold, lift
 * and bob are the horse's, and the zero nod states no head motion rather than a
 * measurement.
 */
export const DEER_GAIT_GALLOP: IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb> =
  {
    ...EQUINE_GAIT_TABLE.gaits.gallop!,
    change: { type: "speed", speed: 4.35 / 0.4 },
    nod: { range: 0, timing: "lead" },
    phases: {
      leftFore: 0,
      rightFore: 1 - 0.153,
      leftHind: 0.603 - 0.088 - 0.153,
      rightHind: 0.603 - 0.153,
    },
    rows: [
      {
        speed: 4.35 / 0.4,
        stride: 0.4,
        deviation: 0,
        stance: (0.4 * 0.24 * 2 * 0.88) / (1 + 0.88),
        hindStance: (0.4 * 0.24 * 2) / (1 + 0.88),
      },
    ],
  };
