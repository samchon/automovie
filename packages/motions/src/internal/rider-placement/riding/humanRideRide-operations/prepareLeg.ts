import type { AutoMovieHumanSide } from "@automovie/interface";

import type { ILeg } from "./ILeg";

/**
 * The reader and the writer of a side's leg field.
 */
export function prepareLeg(side: AutoMovieHumanSide): ILeg {
  return side === "left"
    ? {
        read: (limbs) => limbs.leftLeg,
        write: (limbs, goal): void => {
          limbs.leftLeg = goal;
        },
      }
    : {
        read: (limbs) => limbs.rightLeg,
        write: (limbs, goal): void => {
          limbs.rightLeg = goal;
        },
      };
}
