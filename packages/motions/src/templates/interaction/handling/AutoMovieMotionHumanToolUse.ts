import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanUseTool,
  IAutoMovieResult,
} from "@automovie/interface";

import { useHumanTool } from "../../../internal/tool-use/useHumanTool";

/**
 * Working with a tool held in one hand.
 */
export namespace AutoMovieMotionHumanToolUse {
  /**
   * Hammer, saw, stir or turn a screwdriver from the entered support.
   *
   * The tool is the prop the hand already holds. Its face meets the work, works
   * `count` cycles and returns, the grip closed throughout. An authored surface
   * normal directs the tool into that surface, such as a screw in a ceiling.
   *
   * Events: `ready` as the cycles start, `contact<n>` in each cycle and
   * `recover` as the last one ends.
   *
   * @param context The occurrence, with the tool, the work and the cycles bound.
   * @returns The prepared tool work, or findings. `affordance` means no hand
   *   holds the tool or a site is missing, and `reach` means the work lies
   *   beyond the arm.
   */
  export function useTool(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUseTool.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return useHumanTool(context);
  }

  /** Name {@link useTool} with its parameters as one play of a chain. */
  export function useToolPlaying(
    params: IAutoMovieMotionHumanUseTool.IParams,
  ): IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanUseTool.IParams> {
    return { name: "useTool", template: useTool, params };
  }
}
