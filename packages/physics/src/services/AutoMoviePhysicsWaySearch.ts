import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsClearanceProof } from "./AutoMoviePhysicsClearanceProof";

/** Find by which side a movement gets past what stands in its way. */
export namespace AutoMoviePhysicsWaySearch {
  /** What is asked. */
  export interface IProps {
    /** The solids. */
    readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;

    /**
     * Seconds in which the movement may leave its way. It is on it at both ends.
     */
    readonly interval: IAutoMovieMotionInterval;

    /** The pairs that count, each list up to a second, in order and to the end. */
    readonly stages: readonly IStage[];

    /**
     * The directions in which the movement may leave its way, one to three.
     *
     * @minItems 1
     * @maxItems 3
     */
    readonly freedoms: readonly IFreedom[];

    /**
     * Place all links at a second when the movement leaves its way by so many
     * steps in each freedom, as in the proof. False when no pose exists there. The
     * same input gives the same pose.
     */
    readonly pose: (second: number, departures: Float64Array, out: Float64Array) => boolean;

    /**
     * Metres that the found way keeps beyond each gap.
     *
     * @minimum 0
     */
    readonly slack: number;

    /** Larger gaps at some seconds, because a proof failed there before. */
    readonly extra: readonly IExtra[];

    /**
     * Greatest number of poses that are placed.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly most: number;
  }

  /** Pairs that count until a second. */
  export interface IStage {
    /** The second. */
    readonly until: number;

    /** The pairs. */
    readonly pairs: readonly AutoMoviePhysicsClearanceProof.IPair[];
  }

  /** One direction in which the movement may leave its way. */
  export interface IFreedom {
    /**
     * Departure of one step, in the unit of the caller.
     *
     * @exclusiveMinimum 0
     */
    readonly step: number;

    /**
     * Greatest number of steps to each side.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly steps: number;
  }

  /** A gap that is larger for a time. */
  export interface IExtra {
    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /** Metres beside the gap of every pair. */
    readonly gap: number;
  }

  /** A way past everything, or what stands in the way. */
  export type IFound = IWay | IBlocked;

  /** A way that was found. */
  export interface IWay {
    /** The variant. */
    readonly type: "found";

    /**
     * How far it leaves the declared way in each freedom, in the freedom's unit. It
     * is 0 with the rate 0 at both ends.
     */
    readonly departures: readonly IAutoMovieStagedCurve[];

    /** Least distance beyond the gaps at the poses that were read, metres. */
    readonly least: number;
  }

  /** No way was found. */
  export interface IBlocked {
    /**
     * - `blocked`: a pair misses its gap at an end, where the way must be the
     *   declared one.
     * - `none`: every state that can be reached was visited. It speaks of these
     *   freedoms and steps, and not of the world.
     * - `undecided`: the poses were used up.
     */
    readonly type: "blocked" | "none" | "undecided";

    /** Number of the pair that is in the way, in its stage. */
    readonly pair: number;

    /** Second at which it is. */
    readonly second: number;

    /** Metres that are missing there at least, over everything that was tried. */
    readonly missing: number;

    /** Why, in one sentence. */
    readonly reason: string;
  }

  /**
   * Search a departure from a way over a short time and few directions.
   *
   * It is asked only where a proof found a breach, for the few seconds around it,
   * and never for a whole body or a whole film. Which side is the shorter one can
   * seldom be told from the breach alone, so both are looked at.
   *
   * Among the ways that were found, the one that departs least is taken, and of
   * two equal ones that of the first freedom to its positive side. What moves
   * meanwhile is where it is at each second, so a way behind something that passes
   * is found too. The found way is read at poses and not proven: a proof follows
   * it, and what that proof misses comes back as a larger gap.
   *
   * It is a search over seconds times departures and nothing else, so the cost is
   * bounded by `most` and grows with the product of the freedoms' steps.
   */
  export function find(props: IProps): IAutoMovieStagingResult<IFound> {
    // @todo Try a smooth departure to each side first, then search the states of
    // seconds and steps for the least one. Ways around obstacles that move, and
    // limbs that would pass through a body, need it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMoviePhysicsWaySearch.find", props);
  }
}
