import type { AutoMovieHumanSide, IAutoMovieMotionHumanFoot } from "@automovie/interface";

/** The entry foot support that carries into the next staged action. */
export interface IStrikingStepSupport {
  /**
   * The foot on the ground at the cut, if one bears.
   */
  bearing: AutoMovieHumanSide | undefined;

  /**
   * The floor-height placement for each foot still airborne at the cut.
   */
  landings: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
  >;

  /**
   * Height above the landing placement, metres, at local seconds before the
   * foot's touchdown second, and zero from touchdown on.
   * Parameter side: The foot.
   * Parameter touchdown: The foot's touchdown second.
   * Returns: The height at local seconds.
   */
  prepareRise(
    side: AutoMovieHumanSide,
    touchdown: number,
  ): (t: number) => number;
}
