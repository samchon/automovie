import type {
  IAutoMovieMotionHumanPartKeepClear,
  IAutoMovieMotionHumanPartStayBetween,
} from "@automovie/interface";

/**
 * Declares what parts of the body must not touch while they pass it, and the lines
 * a point has to lie between.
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

  /**
   * Require a point to lie between two lines on the floor at one instant.
   *
   * It moves nothing. Another operation of the action brings the point there.
   *
   * @param props The point, a point of each line and the instant.
   * @returns The requirement, refused when the point lies outside.
   */
  export function stayBetween<Instant extends string>(
    props: IAutoMovieMotionHumanPartStayBetween<Instant>["props"],
  ): IAutoMovieMotionHumanPartStayBetween<Instant> {
    return { type: "stayBetween", props };
  }
}
