import type { IAutoMovieStagingResult } from "@automovie/interface";

import { timeFlight } from "../internal/free-flight/timeFlight";
import type { AutoMoviePhysicsFlight } from "./AutoMoviePhysicsFlight";

/** Tell how long a flight lasts before any other time of a staging is known. */
export namespace AutoMoviePhysicsFlightTiming {
  /** What is asked. */
  export interface IProps extends Pick<
    AutoMoviePhysicsFlight.IProps,
    "body" | "gravity" | "start" | "wishes" | "outside" | "tolerance"
  > {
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
   * A speed that is given beside forces that depend on the state is flown, and the body arrives
   * where that flight gets to the place, or where it is nearest to it.
   *
   * It is the flight of the parabola. Where other forces act, it is the one with which their flight gets there, and the
   * preferred time is that of the parabola with the slowest begin.
   *
   * It reads the wishes without a second. When all places have one, the last of these
   * seconds is the time. A place that no admitted speed reaches gets the time of the
   * nearest speed that does, and is told with that speed. When nothing tells where the
   * flight ends, a time is assumed and told. The cost is that of a formula for
   * each wish, or of a few flights when forces depend on speed.
   */
  export function time(props: IProps): IAutoMovieStagingResult<ITime, ITime> {
    return timeFlight(props);
  }
}
