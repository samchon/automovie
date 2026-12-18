import type {
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_FOLLOW } from "./EQUINE_GAIT_FOLLOW";
import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";
import { QUADRUPED_GAIT_LIMBS } from "./QUADRUPED_GAIT_LIMBS";

/**
 * An ox's walk at one measured speed.
 *
 * Catavitello, Ivanenko and Lacquaniti 2018, eLife 7:e38190,
 * doi:10.7554/eLife.38190, Table 1 and the source data of Figure 2, figure
 * supplement 2, `Bostaurus` rows: two animals at 0.71 m/s. Sheet D gives the
 * stride in seconds, C the stance percentages, and B both fore contacts after
 * the hind contact on the camera's side, which is the model's left.
 *
 * The source gives no phase for the other hind foot, which lands half a stride
 * later by assumption, and no spread, so 0 is authored. Speeds and times stay
 * absolute. The fold, lift, bob and follow are the horse's, and the zero nod
 * states no head motion rather than a measurement.
 */
export const OX_GAIT_TABLE: IAutoMovieGaitTable<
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
        rightFore: 0.7169512028591289 - 0.22450064886615764,
        leftHind: 1 - 0.22450064886615764,
        rightHind: 0.5 - 0.22450064886615764,
      },
      rows: [
        {
          speed: 0.71,
          stride: 1.3083333333333333,
          deviation: 0,
          stance: 1.3083333333333333 * 0.7410615271441992,
          hindStance: 1.3083333333333333 * 0.6880389797326112,
        },
      ],
    },
  },
  // The default height for a query: Bhagat et al. 2022, doi:10.56093/ijans.v92i10.105090, Table 2.
  reference: 1.1932,
  scaling: "absolute",
  hysteresis: 0,
  follow: EQUINE_GAIT_FOLLOW,
};
