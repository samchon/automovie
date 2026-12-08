import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanSwungLegLegBone } from "./IHumanSwungLegLegBone";

/**
 * A leg's bones, hip to toes.
 */
export const HUMAN_SWUNG_LEG_LEGS: Record<AutoMovieHumanSide, readonly IHumanSwungLegLegBone[]> = {
  left: [
    {
      bone: "leftUpperLeg",
      index: AutoMovieEngineBoneIndex.leftUpperLeg,
      pinned: true,
      knee: false,
      foot: false,
    },
    {
      bone: "leftLowerLeg",
      index: AutoMovieEngineBoneIndex.leftLowerLeg,
      pinned: true,
      knee: true,
      foot: false,
    },
    {
      bone: "leftFoot",
      index: AutoMovieEngineBoneIndex.leftFoot,
      pinned: false,
      knee: false,
      foot: true,
    },
    {
      bone: "leftToes",
      index: AutoMovieEngineBoneIndex.leftToes,
      pinned: false,
      knee: false,
      foot: false,
    },
  ],
  right: [
    {
      bone: "rightUpperLeg",
      index: AutoMovieEngineBoneIndex.rightUpperLeg,
      pinned: true,
      knee: false,
      foot: false,
    },
    {
      bone: "rightLowerLeg",
      index: AutoMovieEngineBoneIndex.rightLowerLeg,
      pinned: true,
      knee: true,
      foot: false,
    },
    {
      bone: "rightFoot",
      index: AutoMovieEngineBoneIndex.rightFoot,
      pinned: false,
      knee: false,
      foot: true,
    },
    {
      bone: "rightToes",
      index: AutoMovieEngineBoneIndex.rightToes,
      pinned: false,
      knee: false,
      foot: false,
    },
  ],
};
