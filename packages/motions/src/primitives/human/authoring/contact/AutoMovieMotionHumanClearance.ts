import type { IAutoMovieMotionHumanPartKeepClear } from "@automovie/interface";

/**
 * Declares what parts of the body must not touch while they pass it.
 *
 * Keep an arm and the prop it holds clear with `AutoMovieMotionHumanReach.arm`
 * and its `keep`.
 */
export namespace AutoMovieMotionHumanClearance {
  /**
   * Keep parts of the body off a surface, or fit them through an opening.
   *
   * @param props The parts, the obstacle, the gap in metres and the passage.
   * @returns The operation, which bends the body no more than the gap needs.
   */
  export function keep<Instant extends string>(
    props: IAutoMovieMotionHumanPartKeepClear<Instant>["props"],
  ): IAutoMovieMotionHumanPartKeepClear<Instant> {
    return { type: "keepClear", props };
  }
}
