import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * Each leg's foot and shin bones, toes joint, limb and contact part.
 */
export const LEGS: Record<
  AutoMovieHumanSide,
  {
    foot: number;
    lower: number;
    toes: "leftToes" | "rightToes";
    limb: "leftLeg" | "rightLeg";
    part: "leftFoot" | "rightFoot";
  }
> = {
  left: {
    foot: AutoMovieCoreBoneIndex.leftFoot,
    lower: AutoMovieCoreBoneIndex.leftLowerLeg,
    toes: "leftToes",
    limb: "leftLeg",
    part: "leftFoot",
  },
  right: {
    foot: AutoMovieCoreBoneIndex.rightFoot,
    lower: AutoMovieCoreBoneIndex.rightLowerLeg,
    toes: "rightToes",
    limb: "rightLeg",
    part: "rightFoot",
  },
};
