import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanUseTool,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanTool } from "../../authoring/AutoMovieMotionHumanTool";
import { ToolCycleData } from "../../compose/tool/ToolCycleData";

/* Register the one-handed tool cycles and keep the stock cut table. */
export namespace useTool {
  export type IWork = ToolCycleData.IWork;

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

  export const PERIODS: typeof ToolCycleData.PERIODS = ToolCycleData.PERIODS;
  export const STROKE_SPEED: number = ToolCycleData.STROKE_SPEED;
  export const SLOPES: readonly number[] = ToolCycleData.SLOPES;
  export const RAISE: number = ToolCycleData.RAISE;
  export const TURN: number = ToolCycleData.TURN;
  export const AMPLITUDE_NOVICE: number = ToolCycleData.AMPLITUDE_NOVICE;
  export const AMPLITUDE_ELITE: number = ToolCycleData.AMPLITUDE_ELITE;

  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUseTool.IParams>,
  ): IAutoMovieMotionHumanUseTool.IPlan {
    return AutoMovieMotionHumanTool.cycles(context, context.params);
  }
}
