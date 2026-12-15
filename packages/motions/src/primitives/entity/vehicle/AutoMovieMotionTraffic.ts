import {
  AutoMovieCoreMotionTraffic,
  type IAutoMovieCoreKernelError,
} from "@automovie/core";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieResult,
} from "@automovie/interface";

import { street as streetImplementation } from "../../../internal/nonhuman-transport/traffic";

/** Group drives on authored streets. */
export namespace AutoMovieMotionTraffic {
  /** A lane built from the route of an existing trajectory. */
  export interface ILane extends Omit<
    AutoMovieCoreMotionTraffic.ILane,
    "path"
  > {
    /** Its centreline in the direction of travel. Its original timing is unused. */
    trajectory: IAutoMovieMotionTrajectory.IPlan;
  }

  /** A street with traffic entering and leaving on the film clock. */
  export interface IStreet extends Omit<
    AutoMovieCoreMotionTraffic.IProps,
    "lanes"
  > {
    /** Centreline trajectories and lane connections. */
    lanes: readonly ILane[];
  }

  /** Per-vehicle drives or the traffic kernel's first refusal. */
  export type IResult = IAutoMovieResult<
    AutoMovieCoreMotionTraffic.IDrive[],
    IAutoMovieCoreKernelError<AutoMovieCoreMotionTraffic.RefusalKind>,
    null
  >;

  /**
   * Stage traffic on the routes of existing lane trajectories.
   *
   * The lane trajectories supply road geometry in metres. Vehicles and signals
   * use the street's film seconds. Name lane connections by id, and measure
   * vehicle fronts, stop lines and crossing spans along their lanes.
   *
   * @returns Drives in vehicle order, with poses, lane and event readers, or
   *   the traffic kernel's refusal and how to repair its input.
   * @see {@link AutoMovieCoreMotionTraffic.prepare} for driving behaviour and admission.
   * @see {@link https://dev.epicgames.com/documentation/en-us/unreal-engine/city-sample-project-unreal-engine-demonstration | Unreal City Sample, traffic on a lane network}
   */
  export function street(props: IStreet): IResult {
    return streetImplementation(props);
  }
}
