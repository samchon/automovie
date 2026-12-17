import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPartBalanceKeep,
  IAutoMovieMotionHumanPartBalanceLeanInto,
  IAutoMovieMotionHumanPartTrunkLean,
} from "@automovie/interface";

/**
 * Declares how a standing body keeps its weight over its support.
 *
 * Each function returns one operation of a composition. Its instants are those
 * of the clock it is bound on. Bind it only where the action needs a physical
 * correction.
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

  /**
   * Keep the centre of mass over the bearing soles while the arms or the trunk
   * move.
   *
   * Meet an outside force with {@link leanInto}. Take a step where the shift is
   * too large for planted feet.
   *
   * @param props The part that shifts, its weight and ramps, and the window.
   * @returns The correction.
   */
  export function keep<Instant extends string>(
    props: IAutoMovieMotionHumanBalance.IKeep<Instant>,
  ): IAutoMovieMotionHumanPartBalanceKeep<Instant> {
    return { type: "balanceKeep", props };
  }

  /**
   * Lean into a sustained force so the body's weight meets it, the feet planted.
   *
   * Use it to push a cart, pull a rope, steady a ladder or carry a weight at the
   * hands.
   *
   * @param props The force, what leans and the window.
   * @returns The lean.
   */
  export function leanInto<Instant extends string>(
    props: IAutoMovieMotionHumanBalance.ILeanInto<Instant>,
  ): IAutoMovieMotionHumanPartBalanceLeanInto<Instant> {
    return { type: "balanceLeanInto", props };
  }
}
