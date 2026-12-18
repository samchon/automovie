import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanPartCustodyPlace,
} from "@automovie/interface";

import { HEADWEAR_SITES } from "./HEADWEAR_SITES";
import type { WardrobeHeadwearPhase } from "./WardrobeHeadwearPhase";

/**
 * Lay a held item on the head with the hand on `side`.
 *
 * A hat comes down on the crown with its roll free. Glasses approach the nose
 * bridge square to the face, and the empty hand leaves by its own clear path.
 */
export function declareHeadwearPlace(
  item: IAutoMovieMotionHumanDress.Item,
  prop: string,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPartCustodyPlace<
  WardrobeHeadwearPhase | "start" | "end"
> {
  return {
    type: "custodyPlace",
    props: {
      prop,
      side,
      via: "wear",
      ...(item === "hat"
        ? {
            target: { type: "wear", on: HEADWEAR_SITES.hat },
            retreat: { type: "default", key: "place.setback" },
          }
        : {
            target: {
              type: "wear",
              on: HEADWEAR_SITES.glasses,
              offset: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 1, y: 0, z: 0, w: 0 },
              },
            },
            approach: { x: 0, y: 1, z: 0 },
            freedom: { type: "fixed" },
            retreat: 0,
          }),
      start: "start",
      time: "stroke",
      end: "end",
    },
  };
}
