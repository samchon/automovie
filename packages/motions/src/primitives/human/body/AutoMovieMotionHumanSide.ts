import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * Read a performer's anatomical sides: the other one, and which way each lies.
 *
 * Use it wherever a template mirrors what it states for one side. To choose the
 * hand that suits a target, use `AutoMovieMotionHumanReach.side`.
 */
export namespace AutoMovieMotionHumanSide {
  /**
   * Give the opposite side.
   *
   * Modeled on Unity `AvatarIKGoal` mirroring (`AnimatorStateInfo.mirror`),
   * which swaps a left goal and a right one.
   *
   * @param side A side.
   * @returns The other one.
   */
  export function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
    return side === "left" ? "right" : "left";
  }

  /**
   * Give the sign of a side on the body's lateral axis, which runs to its left.
   *
   * @param side A side.
   * @returns 1 for the left, -1 for the right.
   */
  export function sign(side: AutoMovieHumanSide): 1 | -1 {
    return side === "left" ? 1 : -1;
  }
}
