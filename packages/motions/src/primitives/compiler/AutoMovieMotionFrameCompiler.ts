import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
} from "@automovie/interface";

import { compileHumanFrameQuery } from "../../internal/motion-compiler/compileHumanFrameQuery";

/** Bind declared measurements and scene queries to individual action occurrences. */
export namespace AutoMovieMotionFrameCompiler {
  /**
   * Select a frame service without reading an action. Each application of the
   * plan binds a separate occurrence. Keep the declared operands immutable.
   * Time-dependent readers sample at action-local seconds after binding.
   *
   * @example
   *   const reach = AutoMovieMotionFrameCompiler.compile({
   *     type: "distance",
   *     args: ["arm", 0.5],
   *   });
   *   const metres = reach(context);
   */
  export function compile<K extends keyof IAutoMovieMotionHumanFrame.IInputs>(
    query: IAutoMovieMotionHumanFrame.IQuery<K>,
  ): (context: IAutoMovieMotionHumanActionContext) => IAutoMovieMotionHumanFrame.IOutputs[K] {
    return compileHumanFrameQuery<K>(query);
  }
}
