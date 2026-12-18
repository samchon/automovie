import type {
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanTimedOperation,
  IAutoMovieMotionHumanTool,
} from "@automovie/interface";

import type { HumanLongToolPhase } from "../../../../internal/tool-use/HumanLongToolPhase";
import type { HumanToolPhase } from "../../../../internal/tool-use/HumanToolPhase";
import { declareHumanLongTool } from "../../../../internal/tool-use/declareHumanLongTool";
import { declareHumanToolArm } from "../../../../internal/tool-use/declareHumanToolArm";
import { declareHumanToolClock } from "../../../../internal/tool-use/declareHumanToolClock";

/** Declares repeated work with a tool the performer already holds. */
export namespace AutoMovieMotionHumanTool {
  /**
   * Bring a one-handed tool to its work, repeat its cycles and return.
   *
   * The tool needs a `grip` and a `face` site. A hammer swings about the wrist
   * and lands its face on the work. A saw runs its teeth through the cut, a
   * screwdriver turns about its own line, and a spoon circles inside the
   * vessel. `count` defaults to four cycles.
   *
   * The clock opens the work at `ready` and the return at `recover`. Every
   * cycle publishes `contact<n>`.
   *
   * @param props The tool, the holding hand, the work and the cycles.
   * @returns The arm's operation and the clock it runs on.
   */
  export function cycles(
    props: IAutoMovieMotionHumanTool.ICycles,
  ): IAutoMovieMotionHumanTimedOperation<
    HumanToolPhase,
    IAutoMovieMotionHumanPartReachArm<HumanToolPhase | "end">
  > {
    return {
      clock: declareHumanToolClock(props),
      operation: declareHumanToolArm(props),
    };
  }

  /**
   * Chop, swing, dig or rake with a long tool held in both hands.
   *
   * The trailing hand keeps its grip near the shaft's end. The leading hand
   * slides along the shaft toward the trailing one as the tool comes down. The
   * body lowers and leans when the work lies beyond the arms. `count` defaults
   * to three strokes.
   *
   * The clock names `ready`, `recover` and `contact<n>` for every stroke. A dig
   * adds `drive<n>`, `lever<n>` and `throw<n>`, and a rake adds `pull<n>`.
   *
   * @param props The stroke, the tool, the trailing hand and the work point.
   * @returns Both arms' operation and the clock it runs on.
   */
  export function twoHanded(
    props: IAutoMovieMotionHumanTool.ITwoHanded,
  ): IAutoMovieMotionHumanTimedOperation<
    HumanLongToolPhase,
    IAutoMovieMotionHumanPartReachBoth<HumanLongToolPhase | "end">
  > {
    return declareHumanLongTool(props);
  }
}
