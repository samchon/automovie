import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPartInput,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { compileHumanComposition } from "../../../../internal/motion-compiler/composition/compileHumanComposition";

/**
 * Declares how the parts of one action rest on each other.
 *
 * A template states its clock, base, parts and policy as one composition. The
 * compiler solves the parts in order and joins them. The example holds the
 * right index fingertip at a doorbell, then withdraws.
 *
 * @example
 *   const ring = AutoMovieMotionCompiler.human<"reach" | "press" | "release">({
 *     type: "human",
 *     timing: {
 *       type: "sequence",
 *       props: {
 *         phases: [
 *           { name: "reach", length: { type: "transport", reach: 0.5 }, event: false },
 *           { name: "press", length: 0.3, still: true },
 *           { name: "release", length: { type: "transport", reach: 0.5 } },
 *         ],
 *       },
 *     },
 *     base: { type: "entered", props: {} },
 *     parts: [{ type: "input", operation: "reachArm", index: 0 }],
 *     policy: { decisive: "press" },
 *   });
 */
export namespace AutoMovieMotionHumanAuthoring {
  /**
   * Prepare a composition that occurs once.
   *
   * Compile a composition that several occurrences share once with
   * `AutoMovieMotionCompiler.human` instead.
   *
   * @param context The performer's occurrence.
   * @param composition The action's clock, base, ordered parts and policy.
   * @param binding The operations and choices of this occurrence.
   * @returns The prepared motion, or the findings with the playable prefix.
   */
  export function prepareResult<Phase extends string, Alias extends string = never>(
    context: IAutoMovieMotionHumanActionContext,
    composition: IAutoMovieMotionHumanComposition<Phase, Alias>,
    binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return compileHumanComposition(composition)(context, binding);
  }

  /**
   * Solve an operation on the body that earlier parts moved.
   *
   * @param part The bound operation.
   * @param beneath The slots of the earlier parts, in application order.
   * @returns The operation over those parts.
   */
  export function over(
    part: IAutoMovieMotionHumanPartInput,
    beneath: readonly number[],
  ): IAutoMovieMotionHumanPartInput {
    return { ...part, over: beneath };
  }
}
