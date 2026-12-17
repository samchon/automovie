import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanPartReachArm,
} from "@automovie/interface";

import type { WardrobeHeadwearPhase } from "./WardrobeHeadwearPhase";

/**
 * Steady the item with the hand on `side`: a palm on the temple beside a hat's
 * brim, its fingers up along the head, or the index tip at the ear, where the
 * glasses' temple arm ends.
 */
export function declareHeadwearSteady(
  item: IAutoMovieMotionHumanDress.Item,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPartReachArm<WardrobeHeadwearPhase | "start" | "end"> {
  const hat: boolean = item === "hat";
  const left: boolean = side === "left";
  return {
    type: "reachArm",
    props: {
      side,
      shape: hat ? "flat" : "point",
      stages: [
        {
          type: "goal",
          goal: {
            effector: { type: "hand", side, surface: hat ? "palm" : "indexTip" },
            target: hat
              ? {
                  type: "offset",
                  of: { type: "site", site: left ? "templeLeft" : "templeRight" },
                  transform: {
                    position: { x: 0, y: 0, z: 0 },
                    rotation: { x: 0, y: 1, z: 0, w: 0 },
                  },
                }
              : { type: "site", site: left ? "earLeft" : "earRight" },
            align: "contact",
          },
          start: "strokeStart",
          end: "relax",
        },
      ],
      start: "start",
      back: "end",
    },
  };
}
