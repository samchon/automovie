import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanUseTool,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanTool } from "../../authoring/AutoMovieMotionHumanTool";

/* Register the one-handed tool cycles and keep the stock cut table. */
export namespace useTool {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "useTool";

  /*
   * Cancel table: work stops between cycles.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    stand: [
      {
        window: { start: "recover", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    putDown: [
      {
        window: { start: "recover", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
  };

  /*
   * May be performed over a carrier, such as seated or while another action
   * carries the body: it claims only the parts it moves.
   */
  export const overlay: boolean = true;

  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUseTool.IParams>,
  ): IAutoMovieMotionHumanUseTool.IPlan {
    return AutoMovieMotionHumanTool.cycles(context, context.params);
  }
}
