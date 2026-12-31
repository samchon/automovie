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
   * where that flight gets to the place, or where it is nearest to it. When the flight is bounded in steps, the error of the
   * place must also establish the first arrival within the tolerance of time. A warning tells where it cannot.
   *
   * It is the flight of the parabola. Where other forces act, it is the one with which their flight gets there, and the
   * preferred time is that of the parabola with the slowest begin. Such a flight is followed in steps. Where only the agreement
   * of two lengths of the steps supports it, and no bound of the forces, a warning tells that. A flight that may be off by more
   * than counts as met is an error, and so is one that still misses its place after sixteen tries.
   *
   * It reads the wishes without a second. When all places have one, the last of these
   * seconds is the time. A place that no admitted speed reaches gets the time of the
   * nearest speed that does, and is told with that speed. When nothing tells where the
   * flight ends, a time is assumed and told. Under a height that is the one after which the body is as high
   * as at its begin, and a speed of the begin that is given decides it instead of the height. Where a force changes on the way,
   * that flight is followed too. The cost is that of a formula for each wish, or of a few flights when forces depend on speed.
   */
  export function time(props: IProps): IAutoMovieStagingResult<ITime, ITime> {
    return timeFlight(props);
  }
}
