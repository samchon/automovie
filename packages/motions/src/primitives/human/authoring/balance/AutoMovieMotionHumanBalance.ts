import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPartTrunkLean,
} from "@automovie/interface";

/**
 * Declares how a standing body shifts its weight over its support.
 *
 * The base keeps the centre of mass over what bears it, so an action states only
 * a shift it wants seen. Lean into a steady force with
 * `AutoMovieMotionHumanTrunk.lean`.
 */
export namespace AutoMovieMotionHumanBalance {
  /**
   * Shift the weight sideways over both planted feet, the trunk upright.
   *
   * @param props The signed distance, positive to the performer's left, and the
   *   window with its ramps.
   * @returns The shift.
   */
  export function lateralShift<Instant extends string>(
    props: IAutoMovieMotionHumanBalance.ILateralShift<Instant>,
  ): IAutoMovieMotionHumanPartTrunkLean<Instant> {
    const { by, ...window }: IAutoMovieMotionHumanBalance.ILateralShift<Instant> = props;
    return {
      type: "trunkLean",
      props: { ...window, toward: { type: "heading", azimuth: 90 }, shift: by },
    };
  }
}
