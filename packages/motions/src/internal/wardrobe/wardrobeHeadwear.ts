import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { bindBySide } from "../layered-action/bindBySide";
import { HEADWEAR_SITES } from "./HEADWEAR_SITES";
import { WARDROBE_HEADWEAR } from "./WARDROBE_HEADWEAR";
import type { WardrobeHeadwearPhase } from "./WardrobeHeadwearPhase";
import { declareHeadwearPlace } from "./declareHeadwearPlace";
import { declareHeadwearSteady } from "./declareHeadwearSteady";
import { declareHeldTravel } from "./declareHeldTravel";

/** Lay the held item on the head with its own hand and steady it with the other. */
export function wardrobeHeadwear(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IDressRow>,
  item: IAutoMovieMotionHumanDress.Item,
): ReturnType<typeof WARDROBE_HEADWEAR> {
  const { prop, hand, manner }: AutoMovieMotionHumanWardrobe.IDressRow =
    context.params;
  return WARDROBE_HEADWEAR(
    context,
    bindBySide<WardrobeHeadwearPhase, "ready">(
      hand ?? { type: "holder", prop },
      (side: AutoMovieHumanSide) => {
        const travel: IAutoMovieMotionHumanPhases.Length = {
          type: "transport",
          reach: declareHeldTravel(side, prop, HEADWEAR_SITES[item], "wear"),
        };
        return {
          timing: {
            ...(manner === undefined ? {} : { manner }),
            phases: [
              { name: "approach", length: travel, event: false },
              { name: "strokeStart", length: AutoMovieMotionHumanPhases.pause("beat") },
              { name: "stroke", length: AutoMovieMotionHumanPhases.pause("brief") },
              { name: "relax", length: travel },
            ],
            names: { strokeStart: "ready" },
          },
          groups: [
            [
              declareHeadwearPlace(item, prop, side),
              declareHeadwearSteady(item, AutoMovieMotionHumanDominance.other(side)),
            ],
          ],
        };
      },
    ),
  );
}
