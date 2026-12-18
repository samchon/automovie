import type {
  IAutoMovieMotionMovementGroup,
  IAutoMovieMotionSpacingDriven,
} from "@automovie/interface";

/** Group drives on authored streets. */
export namespace AutoMovieMotionTraffic {
  /** A street with traffic entering and leaving on the film clock. */
  export type IStreet = Omit<IAutoMovieMotionSpacingDriven, "type">;

  /**
   * Stage traffic on the routes of lane trajectories.
   *
   * Vehicles and signals use the street's film seconds. Measure vehicle
   * fronts, stop lines and crossing spans along their lanes.
   */
  export function street(props: IStreet): IAutoMovieMotionMovementGroup {
    return { type: "group", spacing: { type: "driven", ...props } };
  }
}
