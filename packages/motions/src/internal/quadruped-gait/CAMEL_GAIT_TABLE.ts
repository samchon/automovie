import type {
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_FOLLOW } from "./EQUINE_GAIT_FOLLOW";
import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";
import { QUADRUPED_GAIT_LIMBS } from "./QUADRUPED_GAIT_LIMBS";

/**
 * A camel's walk at one measured speed.
 *
 * Catavitello, Ivanenko and Lacquaniti 2018, eLife 7:e38190,
 * doi:10.7554/eLife.38190, Table 1 and the source data of Figure 2, figure
 * supplement 2, `Camelusbactrianus` rows: two Bactrian camels at 1.08 m/s. Sheet
 * D gives the stride in seconds, C the stance percentages, and B both fore
 * contacts after the hind contact on the camera's side, which is the model's
 * left. Using them for a dromedary is an assumption.
 *
 * The source gives no phase for the other hind foot, which lands half a stride
 * later by assumption, and no spread, so 0 is authored. Speeds and times stay
 * absolute. The fold, lift, bob and follow are the horse's, and the zero nod
 * states no head motion rather than a measurement.
 */
export const CAMEL_GAIT_TABLE: IAutoMovieGaitTable<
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
        rightFore: 0.6425789503922897 - 0.14293928555816957,
        leftHind: 1 - 0.14293928555816957,
        rightHind: 0.5 - 0.14293928555816957,
      },
      rows: [
        {
          speed: 1.08,
          stride: 1.7333333333333336,
          deviation: 0,
          stance: 1.7333333333333336 * 0.7194109095774127,
          hindStance: 1.7333333333333336 * 0.66768111169193,
        },
      ],
    },
  },
  // The default height for a query: Diop et al. 2020, doi:10.19182/remvt.31948, Table II.
  reference: 1.847,
  scaling: "absolute",
  hysteresis: 0,
  follow: EQUINE_GAIT_FOLLOW,
};
