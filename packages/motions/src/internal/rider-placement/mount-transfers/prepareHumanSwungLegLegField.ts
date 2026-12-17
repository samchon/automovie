import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanSwungLegLegField } from "./IHumanSwungLegLegField";

/**
 * The reader of a side's leg field.
 */
export function prepareHumanSwungLegLegField(
  side: AutoMovieHumanSide,
): IHumanSwungLegLegField {
  return side === "left"
    ? {
        only: (limbs) => ({ leftLeg: limbs.leftLeg }),
        unseed: (seeds) =>
          seeds === undefined ? undefined : { ...seeds, leftLeg: undefined },
      }
    : {
        only: (limbs) => ({ rightLeg: limbs.rightLeg }),
        unseed: (seeds) =>
          seeds === undefined ? undefined : { ...seeds, rightLeg: undefined },
      };
}
