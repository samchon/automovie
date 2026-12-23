import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "./AutoMoviePhysicsFlight";

/** Tell how long a flight lasts before any other time of a staging is known. */
export namespace AutoMoviePhysicsFlightTiming {
  /** What is asked. */
  export interface IProps
    extends Pick<AutoMoviePhysicsFlight.IProps, "body" | "gravity" | "start" | "wishes" | "outside" | "tolerance"> {
    /**
     * The second of the staging at which it is assumed to leave. A target that moves
     * and a stream that changes are read from there on.
     */
    readonly begins: number;
  }

  /**
   * Seconds after the begin.
   *
   * A place under a bound on the speed is often met in two separate ranges, by a flat
   * way and by a high one. The range of the flat way is given then. A stated height or
   * direction asks for the other.
   */
  export interface ITime {
    /** The least time in which every wish can be met. */
    readonly least: number;

    /** The greatest one. Infinity when nothing bounds it. */
    readonly most: number;

    /** The time of the slowest begin that meets them. */
    readonly prefers: number;
  }

  /**
   * Bound the time from the begin of a flight to its last wanted place.
   *
   * A height fixes it: the body rises for `sqrt(2 height / weight)` and falls for
   * the rest. A speed bounds it from both sides. A place alone leaves it open, and
   * the slowest begin is then preferred. Times of other moments are fitted to this
   * answer, because a flight cannot be hurried afterwards.
   *
   * It reads the wishes without a second. It refuses a place that no admitted speed
   * reaches, with the speed that is missing. The cost is that of a formula for
   * each wish, or of a few flights when forces depend on speed.
   */
  export function time(props: IProps): IAutoMovieStagingResult<ITime> {
    // @todo Solve the fall for the time under the stated height, speed and
    // direction. The times of a staging need it before a flight exists.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMoviePhysicsFlightTiming.time", props);
  }
}
