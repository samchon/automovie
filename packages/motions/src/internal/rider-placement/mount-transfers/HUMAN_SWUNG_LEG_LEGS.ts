import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanSwungLegLegBone } from "./IHumanSwungLegLegBone";

/**
 * A leg's bones, hip to toes.
 */
export const HUMAN_SWUNG_LEG_LEGS: Record<AutoMovieHumanSide, readonly IHumanSwungLegLegBone[]> = {
  left: [
    {
      bone: "leftUpperLeg",
      index: AutoMovieCoreBoneIndex.leftUpperLeg,
      pinned: true,
      knee: false,
      foot: false,
    },
    {
      bone: "leftLowerLeg",
      index: AutoMovieCoreBoneIndex.leftLowerLeg,
      pinned: true,
      knee: true,
      foot: false,
    },
    {
      bone: "leftFoot",
      index: AutoMovieCoreBoneIndex.leftFoot,
      pinned: false,
      knee: false,
      foot: true,
    },
    {
      bone: "leftToes",
      index: AutoMovieCoreBoneIndex.leftToes,
      pinned: false,
      knee: false,
      foot: false,
    },
  ],
  right: [
    {
      bone: "rightUpperLeg",
      index: AutoMovieCoreBoneIndex.rightUpperLeg,
      pinned: true,
      knee: false,
      foot: false,
    },
    {
      bone: "rightLowerLeg",
      index: AutoMovieCoreBoneIndex.rightLowerLeg,
      pinned: true,
      knee: true,
      foot: false,
    },
    {
      bone: "rightFoot",
      index: AutoMovieCoreBoneIndex.rightFoot,
      pinned: false,
      knee: false,
      foot: true,
    },
    {
      bone: "rightToes",
      index: AutoMovieCoreBoneIndex.rightToes,
      pinned: false,
      knee: false,
      foot: false,
    },
  ],
};
