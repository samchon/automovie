import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readClearances } from "../internal/clearance/readClearances";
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
     * needed. Omit this to request every distance. Check `exact` on the
     * result when a cut or compound wall can leave only a bound.
     *
     * @minimum 0
     */
    readonly near?: number;
  }

  /** The distance of one pair. */
  export interface IReading {
    /** Metres between the surfaces, negative for a depth. */
    readonly distance: number;

    /**
     * Lower and upper bounds on the signed clearance in metres, including rounding.
     * A rejected ball and mesh can give a stronger lower bound than the cutoff
     * from the boxes they skipped. The upper bound then remains infinite.
     */
    readonly near: number;
    readonly far: number;

    /** Bounds on the true clearance minus distance when an exact projection lies between floats. */
    readonly residual?: { readonly near: number; readonly far: number };

    /**
     * Exact signed projection when the winning gap falls between floats.
     * Compare overlapping residuals with Geometry's `compareSeparationGaps`.
     * The projection survives later reads but is omitted by JSON and object spread.
     */
    readonly projection?: AutoMovieGeometrySeparationOperations.ISeparationGap;

    /**
     * Whether it is the distance itself, up to the rounding of binary64 arithmetic. A verdict on
     * a gap comes from the proof, which allows for that rounding. Else it is a bound: below it because the pair is
     * far or because several solids of a wall hold `a` together, or a depth that is there
     * where `a` cuts a surface of triangles and may lie deeper. Over a ground that is drawn
     * in triangles it is off by the height between them and the rule at most.
     */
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
   * A cylindrical wall uses its axis and caps. Other cylinder queries use
   * a circumscribed 64-sided prism. Its radial excess is about 0.121 percent
   * of the radius. The proof carries the outward bound for each prism.
   * A ground is solid below its face and within its boundary.
   *
   * A pair whose link has no solid is told as `missing`, and one without a distance as
   * `unsupported`: two grounds, or a ground or an open surface around something. Its place in
   * the answer is `null` then, and all others have their reading. The cost grows with the
   * pairs that are nearer than `near`.
   */
  export function read(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IReading[], readonly (IReading | null)[]> {
    return readClearances(props);
  }
}
