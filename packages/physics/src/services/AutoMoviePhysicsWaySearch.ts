import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { findWay } from "../internal/way-search/findWay";
import type { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsClearanceProof } from "./AutoMoviePhysicsClearanceProof";

/** Lead a movement past what stands in its way. */
export namespace AutoMoviePhysicsWaySearch {
  /** What is asked. */
  export interface IProps {
    /** The solids. */
    readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;

    /**
     * The seconds at which the way is read, such as the frames of a picture. The movement may
     * leave its way between the first and the last one and is on it at both.
     *
     * @minItems 2
     */
    readonly seconds: readonly number[];

    /** The pairs that count, each list up to a second, in order. After the last one none does. */
    readonly stages: readonly IStage[];

    /** The coordinates that may leave their way. */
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

    /**
     * Bring departures back into what the joints admit together at a second, in place. It only takes
     * them nearer to the way, and a pose on the way itself stays where it is.
     */
    readonly hold: Hold;

    /**
     * Metres beyond each gap to which the way is led, and by which a gap may be missed.
     *
     * @exclusiveMinimum 0
     */
    readonly slack: number;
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

  /** Take departures back to what the joints admit. */
  export type Hold = (second: number, departures: Float64Array) => void;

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

  /** How a movement gets past something. */
  export interface IWay {
    /**
     * How far each freedom leaves its way, radians or metres, or none where the declared
     * way is kept. It is 0 with the rate 0 at both ends.
     */
    readonly departures: readonly IAutoMovieStagedCurve[];

    /** What is still missed most, or `null` when every gap is kept at each second. */
    readonly left: ILeft | null;
  }

  /** A pair that is still too near. */
  export interface ILeft {
    /** Number of the pair in its stage. */
    readonly pair: number;

    /** Second at which it is nearest. */
    readonly second: number;

    /** Metres below its gap. */
    readonly missing: number;
  }

  /**
   * Lead a movement around what it comes too near to over a short time.
   *
   * It gets one more key at the deepest second, eased in and out. The key is the cheapest of
   * up to eight sides around the motion, each compared by one pose, because the breach alone
   * seldom tells which side is the shorter one. Where the way still touches beside that
   * second, the key is held over all seconds that are missed, once, as far as `hold` admits it
   * at each of them.
   *
   * What moves meanwhile is where it is at each second, so something that passes is passed
   * behind. A second obstacle, a pocket out of which the way would first have to go back, and
   * a pair that is too near up to an end are not solved but told, with the way that misses
   * least. The way is read at the given seconds, so what passes between two of these is not
   * seen. Each second is placed at most three times, once of them on the declared way, beside
   * at most ten poses at the deepest second.
   *
   * @param work Count pose calls, pair queries and detour attempts during this search.
   */
  export function find(
    props: IProps,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieStagingResult<IWay, IWay> {
    return findWay(props, work);
  }
}
