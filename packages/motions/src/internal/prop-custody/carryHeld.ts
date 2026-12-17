import type { IAutoMovieMotionHumanPartSided } from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { actBySide } from "../guard-pose/actBySide";

/** Keep a prop through the whole action in the hand that enters holding it. */
export function carryHeld(
  prop: string,
): IAutoMovieMotionHumanPartSided<"start" | "end"> {
  return actBySide({ type: "holder", prop }, (side) =>
    AutoMovieMotionHumanCustody.prepareCarry({
      prop,
      sides: [side],
      start: "start",
      end: "end",
    }));
}
