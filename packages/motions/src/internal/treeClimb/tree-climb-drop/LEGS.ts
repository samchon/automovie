import { AutoMovieEngineBoneIndex } from "@automovie/engine";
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
    foot: AutoMovieEngineBoneIndex.leftFoot,
    lower: AutoMovieEngineBoneIndex.leftLowerLeg,
    toes: "leftToes",
    limb: "leftLeg",
    part: "leftFoot",
  },
  right: {
    foot: AutoMovieEngineBoneIndex.rightFoot,
    lower: AutoMovieEngineBoneIndex.rightLowerLeg,
    toes: "rightToes",
    limb: "rightLeg",
    part: "rightFoot",
  },
};
