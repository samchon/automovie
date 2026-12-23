import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsClearanceProof } from "./AutoMoviePhysicsClearanceProof";

/** Read how near solids are to each other at one pose. */
export namespace AutoMoviePhysicsClearanceReading {
  /** What is asked. */
  export interface IProps {
    /** The solids. */
    readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;

    /** The pairs. */
    readonly pairs: readonly AutoMoviePhysicsClearanceProof.IPair[];

    /** Place and attitude of every link, seven numbers each, as in the proof. */
    readonly places: Float64Array;

    /**
     * Metres beside the gap beyond which only a lower bound of the distance is
     * needed. Absent, every distance is exact.
     *
     * @minimum 0
     */
    readonly near?: number;
  }

  /** The distance of one pair. */
  export interface IReading {
    /** Metres between the surfaces, negative for a depth. */
    readonly distance: number;

    /** Whether it is the distance itself, or a bound below it because it is far. */
    readonly exact: boolean;

    /** Nearest point of `a`, or its deepest one, in the world. */
    readonly pointA: IAutoMovieVector3;

    /** The same of `b`. */
    readonly pointB: IAutoMovieVector3;

    /** Unit direction from `a` to `b` in which they part soonest. */
    readonly normal: IAutoMovieVector3;
  }

  /**
   * Give distance, nearest points and direction of each pair.
   *
   * It speaks of this one pose and proves nothing about the time around it. For an
   * inner pair the distance is what is left to the wall. The answers stand in the
   * order of the pairs, and equal input gives equal output. Of several points at the
   * same distance the first in the order of the solids is taken.
   *
   * A pair whose link has no solid is refused as `missing`. The cost grows with the
   * pairs that are nearer than `near`.
   */
  export function read(props: IProps): IAutoMovieStagingResult<readonly IReading[]> {
    // @todo Compare the balls first, then the solids, and give the points of the
    // nearest pair. The solve of a pose needs the direction in which a surface is
    // left, the judge a distance, and the search for a way both.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMoviePhysicsClearanceReading.read", props);
  }
}
