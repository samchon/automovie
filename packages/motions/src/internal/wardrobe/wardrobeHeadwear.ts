import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { HEADWEAR_SITES } from "./HEADWEAR_SITES";
import { WARDROBE_HEADWEAR } from "./WARDROBE_HEADWEAR";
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
  const by: IAutoMovieMotionHumanSideRule = { type: "holder", prop };
  function carry(side: AutoMovieHumanSide): IAutoMovieMotionHumanPhases.Length {
    return {
      type: "transport",
      reach: declareHeldTravel(side, prop, HEADWEAR_SITES[item], "wear"),
    };
  }
  const travel: IAutoMovieMotionHumanPhases.Length =
    hand === undefined
      ? { type: "sided", by, left: carry("left"), right: carry("right") }
      : carry(hand);
  return WARDROBE_HEADWEAR(context, {
    timing: {
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "approach", length: travel, event: false },
        {
          name: "strokeStart",
          length: AutoMovieMotionHumanPhases.pause("beat"),
        },
        { name: "stroke", length: AutoMovieMotionHumanPhases.pause("brief") },
        { name: "relax", length: travel },
      ],
      names: { strokeStart: "ready" },
    },
    groups: [
      hand === undefined
        ? [
            {
              type: "sided",
              by,
              left: declareHeadwearPlace(item, prop, "left"),
              right: declareHeadwearPlace(item, prop, "right"),
            },
            {
              type: "sided",
              by,
              left: declareHeadwearSteady(item, "right"),
              right: declareHeadwearSteady(item, "left"),
            },
          ]
        : [
            declareHeadwearPlace(item, prop, hand),
            declareHeadwearSteady(item, hand === "left" ? "right" : "left"),
          ],
    ],
  });
}
