import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The take-off shoulders and root in world metres. */
export interface IPoleVaultTakeoffFrame {
  /**
   * Each holding arm's shoulder joint as the take-off solves it, world
   * metres.
   */
  shoulders: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>;

  /**
   * The take-off's root, world metres.
   */
  root: IAutoMovieVector3;
}
