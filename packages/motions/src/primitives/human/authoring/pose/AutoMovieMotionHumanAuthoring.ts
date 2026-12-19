import type { IAutoMovieMotionHumanPartInput } from "@automovie/interface";

/**
 * Declares how the parts of one action rest on each other.
 *
 * A template states its clock, base, parts and policy as one composition to
 * `AutoMovieMotionCompiler.human`, which the Motion compiler prepares. This
 * namespace keeps the declaration-only helper that places one part over the
 * earlier parts that moved the body beneath it.
 */
export namespace AutoMovieMotionHumanAuthoring {
  /**
   * Declare that a part operation is solved on the body that earlier parts
   * moved.
   *
   * @param part The operation declaration.
   * @param beneath The slots of the earlier parts, in application order.
   * @returns The operation declaration over those parts.
   */
  export function over(
    part: IAutoMovieMotionHumanPartInput,
    beneath: readonly number[],
  ): IAutoMovieMotionHumanPartInput {
    return { ...part, over: beneath };
  }
}
