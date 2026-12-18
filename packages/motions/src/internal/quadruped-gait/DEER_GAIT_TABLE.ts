import type {
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { DEER_GAIT_GALLOP } from "./DEER_GAIT_GALLOP";
import { EQUINE_GAIT_FOLLOW } from "./EQUINE_GAIT_FOLLOW";
import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";
import { QUADRUPED_GAIT_LIMBS } from "./QUADRUPED_GAIT_LIMBS";

/**
 * A sika deer's walk at one measured speed and a deer's rotary gallop
 * (`DEER_GAIT_GALLOP`).
 *
 * The walk is from Catavitello, Ivanenko and Lacquaniti 2018, eLife 7:e38190,
 * doi:10.7554/eLife.38190, Table 1 and the source data of Figure 2, figure
 * supplement 2, `Cervusnippon` rows: three sika walking freely in Nara at
 * 0.78 m/s. Sheet D gives the stride in seconds, C the stance percentages, and B
 * both fore contacts after the hind contact on the camera's side, which is the
 * model's left.
 *
 * The source gives no phase for the other hind foot, which lands half a stride
 * later by assumption, and no spread, so 0 is authored. Speeds and times stay
 * absolute. The fold, lift, bob and follow are the horse's, and the zero nod
 * states no head motion rather than a measurement.
 */
export const DEER_GAIT_TABLE: IAutoMovieGaitTable<
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb
> = {
  limbs: QUADRUPED_GAIT_LIMBS,
  order: ["walk", "gallop"],
  gaits: {
    walk: {
      ...EQUINE_GAIT_TABLE.gaits.walk!,
      nod: { range: 0, timing: "support" },
      phases: {
        leftFore: 0,
        rightFore: 0.7700624657146398 - 0.2589911698607351,
        leftHind: 1 - 0.2589911698607351,
        rightHind: 0.5 - 0.2589911698607351,
      },
      rows: [
        {
          speed: 0.78,
          stride: 1.136111111111111,
          deviation: 0,
          stance: 1.136111111111111 * 0.7704956892177161,
          hindStance: 1.136111111111111 * 0.7239413565500523,
        },
      ],
    },
    gallop: DEER_GAIT_GALLOP,
  },
  // The default height for a query: adult males in Ochiai and Asada 1995, Chiba 3(2):223-232, Table 3.
  reference: 0.836,
  scaling: "absolute",
  hysteresis: 0,
  follow: EQUINE_GAIT_FOLLOW,
};
