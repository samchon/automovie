import type {
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionTravelStride,
} from "@automovie/interface";

/** Footfall timing for the four walking pairs of a crab. */
export namespace AutoMovieMotionCrab {
  /** The two planting effector ids of a walking pair. */
  export type IWalkingPair = Required<IAutoMovieMotionTravelStride.IPair>;

  /** The four walking pairs, step offsets and film clock. */
  export interface IMetachronal extends Omit<
    IAutoMovieMotionTravelStride,
    "type" | "pairs"
  > {
    /** Four walking pairs from front to back, with distinct effector ids. */
    pairs: readonly [IWalkingPair, IWalkingPair, IWalkingPair, IWalkingPair];
  }

  /** The four walking pairs, duty factor and clock for alternating groups. */
  export type IAlternatingTetrapod = Omit<IMetachronal, "lag" | "opposition">;

  /**
   * Time two alternating sets of four crab feet.
   *
   * Neighbouring feet on each side and corresponding feet across the body land
   * half a stride apart. A duty of 0.5 switches support between the two sets at
   * each half-turn.
   *
   * @see {@link https://polypedal.berkeley.edu/publications/013_Blickhan_LocomotionEnergeticsoftheGhostCrabII_JExpBiol_1987.pdf | Blickhan and Full, sideways crab gait discussion}
   */
  export function alternatingTetrapod(
    props: IAlternatingTetrapod,
  ): IAutoMovieMotionMovementEntity {
    return metachronal({ ...props, lag: 0.5, opposition: 0.5 });
  }

  /**
   * Time a metachronal stepping wave from the hind pair to the front.
   *
   * Each pair ahead lands `lag` turns later and the right foot of each pair
   * `opposition` turns after the left.
   */
  export function metachronal(
    props: IMetachronal,
  ): IAutoMovieMotionMovementEntity {
    return { type: "entity", travels: [{ type: "stride", ...props }] };
  }
}
