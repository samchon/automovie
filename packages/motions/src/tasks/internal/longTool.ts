import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanLongTool,
} from "@automovie/interface";

import { AutoMovieMotionHumanTool } from "../../authoring/AutoMovieMotionHumanTool";

/* Register the two-handed tool cycles and keep the stock cut table. */
export namespace longTool {
  /*
   * The action's key.
   */
  export const name: AutoMovieMotionHumanActionKey = "longTool";

  /*
   * Work stops at the recovery.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    any: [
      { window: { start: "recover", end: 1 }, kind: "inertialize", entry: 0 },
    ],
  };

  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLongTool.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanTool.twoHanded(context, context.params);
  }
}
