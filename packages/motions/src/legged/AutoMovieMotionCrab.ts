import {
  AutoMovieEngineMotionCycle,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionPreparationSuccess,
} from "@automovie/interface";

/** Footfall timing for the four walking pairs of a crab. */
export namespace AutoMovieMotionCrab {
  /** The two planting effector ids of a walking pair. */
  export type IWalkingPair = Required<
    AutoMovieEngineMotionCycle.IMetachronalPair
  >;

  /** The four walking pairs, step offsets and film clock. */
  export interface IMetachronal
    extends
      Omit<AutoMovieEngineMotionCycle.IMetachronal, "pairs">,
      Omit<IAutoMovieMotionCycle.ITime, "name" | "footfalls"> {
    /** Four walking pairs from front to back, with distinct effector ids. */
    pairs: readonly [IWalkingPair, IWalkingPair, IWalkingPair, IWalkingPair];
  }

  /** The four walking pairs, duty factor and clock for alternating groups. */
  export type IAlternatingTetrapod = Omit<IMetachronal, "lag" | "opposition">;

  /** The prepared stride clock or the gait kernel's refusal. */
  export type IResult =
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionCycle.IPlanned>
    | IAutoMovieEngineRefusal<AutoMovieEngineMotionCycle.MetachronalRefusal>;

  /**
   * Time two alternating sets of four crab feet.
   *
   * Neighboring feet on each side and corresponding feet across the body
   * land half a stride apart. A duty of 0.5 switches support between the two
   * sets at each half-turn. A higher duty overlaps their support windows.
   * A lower duty leaves an unsupported interval between groups. The hind
   * left is the zero-phase foot.
   *
   * @param props The walking pairs, stance share and constant-frequency clock.
   * @returns The `stride` clock or the gait kernel's refusal and correction.
   * @throws {Error} If frequency is nonpositive or end does not follow start.
   * @see {@link metachronal} for reading the plan and placement requirements.
   * @see {@link https://polypedal.berkeley.edu/publications/013_Blickhan_LocomotionEnergeticsoftheGhostCrabII_JExpBiol_1987.pdf | Blickhan and Full, sideways crab gait discussion}
   */
  export function alternatingTetrapod(props: IAlternatingTetrapod): IResult {
    return metachronal({ ...props, lag: 0.5, opposition: 0.5 });
  }

  /**
   * Time a metachronal stepping wave from the hind pair to the front.
   *
   * Give duty above zero and below one. Each pair ahead lands `lag` turns
   * later. The right foot in each pair follows the left by `opposition` turns,
   * defaulting to half a stride. Both offsets are in [0, 1). Read
   * `footfalls(t)` for touchdown and stance shares in front-to-back order,
   * left then right. Read `when(turns)` to place those cues on the film clock.
   * Clock phase holds outside the authored window.
   *
   * World-space side-stepping needs `AutoMovieMotionLegged.move` to accept
   * four distinct pairs and preserve the carapace heading across the course.
   *
   * @param props The walking pairs, footfall offsets and constant-frequency clock.
   * @returns The `stride` clock or the gait kernel's refusal and correction.
   * @throws {Error} If frequency is nonpositive or end does not follow start.
   * @see {@link AutoMovieEngineMotionCycle.metachronal} for the gait table.
   * @see {@link AutoMovieEngineMotionCycle.prepareFromTime} for time bounds.
   */
  export function metachronal(props: IMetachronal): IResult {
    const { pairs, duty, lag, opposition, ...clock }: IMetachronal = props;
    const footfalls: ReturnType<typeof AutoMovieEngineMotionCycle.metachronal> =
      AutoMovieEngineMotionCycle.metachronal({ pairs, duty, lag, opposition });
    if (!footfalls.success) return footfalls;
    return {
      success: true,
      value: AutoMovieEngineMotionCycle.prepareFromTime({
        ...clock,
        name: "stride",
        footfalls: footfalls.value,
      }),
    };
  }
}
