import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { measureInfluence } from "../internal/influence/measureInfluence";
import type { AutoMoviePhysicsImpact } from "./AutoMoviePhysicsImpact";
import type { AutoMoviePhysicsInfluencePreparing } from "./AutoMoviePhysicsInfluencePreparing";

/** Tell what stated forces do to bodies whose movement is known. */
export namespace AutoMoviePhysicsInfluenceMeasuring {
  /** What is asked. */
  export interface IProps {
    /** The bodies. */
    readonly bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[];

    /** Movement of each root in the world, in the order of `bodies`. */
    readonly roots: readonly AutoMoviePhysicsInfluencePreparing.IMove[];

    /** Everything that acts. */
    readonly laws: readonly AutoMoviePhysicsInfluencePreparing.ILaw[];

    /** Acceleration of free fall, metres per second squared. */
    readonly gravity: IAutoMovieVector3;

    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * Greatest error of a force as a share of the weight that its body has at 9.80665
     * metres per second squared, whatever `gravity` is.
     *
     * @exclusiveMinimum 0
     */
    readonly tolerance: number;
  }

  /** What acts on the bodies. */
  export interface IMeasured {
    /** Forces over time, one for each statement and link that it reaches. */
    readonly applied: readonly IApplied[];

    /** Pushes at single seconds, in order of time. */
    readonly pushes: readonly IPushed[];

    /** Ties that parted, in order of time. */
    readonly parted: readonly IParted[];

    /** First touches of a body with the surface of a fluid, in order of time. */
    readonly entered: readonly IEntered[];

    /**
     * Numbers about a stream that no rig stated and that were taken from what is
     * published, with their error as a share.
     */
    readonly assumed: readonly IAssumed[];

    /** What a fluid can bear of each body that it surrounds, one for each statement and body. */
    readonly borne: readonly IBorne[];
  }

  /** The volume of a body in a fluid. */
  export interface IBorne {
    /** Number of the statement. */
    readonly statement: number;

    /** Number of the body. */
    readonly body: number;

    /**
     * Cubic metres of all its solids together. Where two of them overlap it counts twice, so a body
     * that floats too high shows its cause here.
     */
    readonly volume: number;

    /** Its mass over that volume, kg/m³, or `null` without a volume. */
    readonly density: number | null;
  }

  /** The force of one statement on one link. */
  export interface IApplied {
    /** Number of the statement. */
    readonly statement: number;

    /** Number of the body. */
    readonly body: number;

    /** Number of the link. */
    readonly link: number;

    /** Newtons in world axes. */
    readonly force: IAutoMovieStagedCurve;

    /** Newton metres about the origin of the link, in world axes. */
    readonly moment: IAutoMovieStagedCurve;
  }

  /** A push with its second. */
  export interface IPushed {
    /** Second. */
    readonly second: number;

    /** Number of the statement. */
    readonly statement: number;

    /** The push. */
    readonly push: AutoMoviePhysicsImpact.IPush;
  }

  /** The end of a tie. */
  export interface IParted {
    /** Second. */
    readonly second: number;

    /** Number of the statement. */
    readonly statement: number;
  }

  /** A body that begins to touch the surface of a fluid. */
  export interface IEntered {
    /** Second. */
    readonly second: number;

    /** Number of the statement. */
    readonly statement: number;

    /** Number of the body. */
    readonly body: number;
  }

  /** A number that nobody stated. */
  export interface IAssumed {
    /** Number of the statement. */
    readonly statement: number;

    /** Number of the body. */
    readonly body: number;

    /** Number of the link. */
    readonly link: number;

    /** Its error as a share of the force. */
    readonly error: number;
  }

  /**
   * Compute force and moment over time on every link.
   *
   * It is the same law as for a body that flies freely, read along a movement that
   * is known. So a limb that is led through water and a stone that sinks beside it
   * feel one fluid. A solve reads the answer as something that is given.
   *
   * Between the seconds that were computed the curves stay within the tolerance, by a bound on how fast each force can
   * change. Where nothing gives such a bound, or it does not suffice, the error is estimated. A
   * tie that is pulled beyond its limit parts and does nothing afterwards. The cost
   * grows with the solids, with the pieces of the movements and with the tolerance.
   *
   * There are curves for every request. Findings tell beside them what was assumed or
   * left out, where a curve misses its force by more than the tolerance, and as `undecided` from which second on
   * the error is only estimated.
   */
  export function measure(
    props: IProps,
  ): IAutoMovieStagingResult<IMeasured, IMeasured> {
    return measureInfluence(props);
  }
}
