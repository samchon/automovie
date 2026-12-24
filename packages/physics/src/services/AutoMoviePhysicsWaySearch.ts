import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { findWay } from "../internal/way-search/findWay";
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
     * The coordinates that may leave their way.
     *
     * @minItems 1
     */
    readonly freedoms: readonly IFreedom[];

    /**
     * Place all links at a second when the coordinates leave their way by so many
     * radians or metres, as in the proof. Where contacts hold, it gives the nearest
     * pose that keeps them. False when no pose exists there. The same input gives the
     * same pose.
     */
    readonly pose: Pose;

    /**
     * Tell how a point in the world, taken as a point of a link, moves with each
     * freedom at that pose: metres along x, y and z for each radian or metre.
     */
    readonly lean: Lean;

    /** Give the least and the greatest departure of each freedom at a second. */
    readonly room: Room;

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

  /** Write the places of all links, or tell that no pose exists. */
  export type Pose = (
    second: number,
    departures: Float64Array,
    out: Float64Array,
  ) => boolean;

  /** Write how a point of a link moves with each freedom. */
  export type Lean = (
    second: number,
    departures: Float64Array,
    link: number,
    point: IAutoMovieVector3,
    out: Float64Array,
  ) => void;

  /** Write the least and the greatest departure of each freedom. */
  export type Room = (second: number, out: Float64Array) => void;

  /** Pairs that count until a second. */
  export interface IStage {
    /** The second. */
    readonly until: number;

    /** The pairs. */
    readonly pairs: readonly AutoMoviePhysicsClearanceProof.IPair[];
  }

  /** One coordinate that may leave its way. */
  export interface IFreedom {
    /**
     * Cost of its squared departure, as in the solve of a pose. Only ratios count.
     *
     * @exclusiveMinimum 0
     */
    readonly cost: number;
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
     * How far each freedom leaves its way, radians or metres. It is 0 with the rate 0
     * at both ends.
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
     * - `none`: neither a side that was tried nor a way over layers of time leads past.
     *   It does not say that there is no way.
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
   * Find a departure from a way over a short time.
   *
   * It is asked only where a proof found a breach, for the few seconds around it,
   * and never for a whole film. Which side is the shorter one can seldom be told from
   * the breach alone, so several are looked at. A way past something is one more pose
   * that is passed without a stop.
   *
   * Among the ways that were found, the one with the least squared acceleration of
   * the departures by their costs is taken, and of two equal ones the one that was
   * tried first. What moves meanwhile is where it is at each second, so a way behind
   * something that passes is found too. The found way is read at poses and not proven: a
   * proof follows it, and what that proof misses comes back as a larger gap.
   *
   * At an end nothing can leave its way. Where the declared way keeps its gap there and
   * less than the slack beside it, as in a touch, the slack is asked in growing measure
   * from that end on.
   *
   * It looks at a fixed number of sides first. Only where none of them leads past, it
   * looks for a way over layers of time that may first go elsewhere, such as out of a
   * pocket. There it knows three departures alone: both shifts of the points that meet,
   * and one that leaves them as they are. So it is no search over all states, and its
   * cost is bounded by `most`.
   */
  export function find(props: IProps): IAutoMovieStagingResult<IFound> {
    return findWay(props);
  }
}
