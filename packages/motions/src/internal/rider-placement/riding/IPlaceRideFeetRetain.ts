import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

/**
 * The entering fit of one foot and the named support it should continue.
 */
export interface IPlaceRideFeetRetain {
  /**
   * The entry's declared base and active supports.
   */
  entry: Pick<IAutoMovieMotionHumanEntryState, "base" | "supports">;

  /**
   * The foot actually displayed at the cut.
   */
  foot: Pick<
    IAutoMovieMotionHumanEntryState.IFoot,
    "ankle" | "rotation" | "planted"
  >;

  /**
   * The entering leg goal, in world metres.
   */
  goal: IAutoMovieHumanLimbGoal;

  /**
   * The carrier's named material reader.
   */
  support: IAutoMovieMotionHumanPropReader;

  /**
   * The rider's foot that bears.
   */
  side: AutoMovieHumanSide;

  /**
   * The explicitly named support on the carrier.
   */
  id: string;

  /**
   * The film second of the cut.
   */
  start: number;
}
