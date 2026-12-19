import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { WARDROBE_JACKET_ON } from "./WARDROBE_JACKET_ON";
import { declareHeldTravel } from "./declareHeldTravel";
import { declareJacketSeat } from "./declareJacketSeat";
import { declareWardrobeCollar } from "./declareWardrobeCollar";

/** Carry the held jacket to the collar, let it be worn and bring the hand back. */
export function wardrobeJacketOn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IJacketOn>,
): ReturnType<typeof WARDROBE_JACKET_ON> {
  const { prop, hand }: AutoMovieMotionHumanWardrobe.IJacketOn = context.params;
  const length: IAutoMovieMotionHumanPhases.Length =
    hand === undefined
      ? {
          type: "sided",
          by: { type: "holder", prop },
          left: travel("left"),
          right: travel("right"),
        }
      : travel(hand);
  function travel(side: AutoMovieHumanSide): IAutoMovieMotionHumanPhases.Length {
    return {
      type: "transport",
      reach: declareHeldTravel(side, prop, declareWardrobeCollar(), "wear"),
    };
  }
  return WARDROBE_JACKET_ON(context, {
    timing: {
      phases: [
        { name: "approach", length, event: false },
        { name: "jacketWorn", length },
      ],
      names: { end: "relax" },
    },
    groups: [
      [
        declareJacketSeat({
          prop,
          ...(hand === undefined ? {} : { hand }),
          start: "start",
          worn: "jacketWorn",
          end: "end",
        }),
      ],
    ],
  });
}
