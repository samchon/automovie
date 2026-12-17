import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanUseTool,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { compileToolUse } from "./compileToolUse";
import { motionHumanToolCycles } from "./motionHumanToolCycles";

/** Prepare the one-handed tool cycles with their own clock and cut windows. */
export function useTool(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUseTool.IParams>,
): ReturnType<typeof compileToolUse> {
  return compileToolUse(context, motionHumanToolCycles(context), {
    get interrupts(): IAutoMovieMotionHumanPreparedCuts {
      return {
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
    },
  });
}
