import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { bindBySide } from "../layered-action/bindBySide";
import { WARDROBE_JACKET_ON } from "./WARDROBE_JACKET_ON";
import { declareHeldTravel } from "./declareHeldTravel";
import { declareJacketSeat } from "./declareJacketSeat";
import { declareWardrobeCollar } from "./declareWardrobeCollar";

/** Carry the held jacket to the collar, let it be worn and bring the hand back. */
export function wardrobeJacketOn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IJacketOn>,
): ReturnType<typeof WARDROBE_JACKET_ON> {
  const { prop, hand }: AutoMovieMotionHumanWardrobe.IJacketOn = context.params;
  return WARDROBE_JACKET_ON(
    context,
    bindBySide<"approach" | "jacketWorn", "relax">(
      hand ?? { type: "holder", prop },
      (side: AutoMovieHumanSide) => {
        const length: IAutoMovieMotionHumanPhases.Length = {
          type: "transport",
          reach: declareHeldTravel(side, prop, declareWardrobeCollar(), "wear"),
        };
        return {
          timing: {
            phases: [
              { name: "approach", length, event: false },
              { name: "jacketWorn", length },
            ],
            names: { end: "relax" },
          },
          groups: [
            [declareJacketSeat({ prop, hand: side, start: "start", worn: "jacketWorn", end: "end" })],
          ],
        };
      },
    ),
  );
}
