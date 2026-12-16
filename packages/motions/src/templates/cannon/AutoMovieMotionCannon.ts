import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionProp,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCannonRecoil } from "../../internal/cannon-ballistics/prepareCannonRecoil";
import { prepareCannonShot } from "../../internal/cannon-ballistics/prepareCannonShot";

/**
 * Cannon entity laws: closed-form carriage recoil and run-up on the field
 * gun's articulated track, and piecewise-analytic bouncing round-shot flight
 * from the gun's launch state.
 */
export namespace AutoMovieMotionCannon {
  /**
   * Muzzle launch data in the cannon's local space, structurally matching
   * `AutoMovieArchetypeCannon.ILaunch`.
   */
  export interface ILaunch {
    /** The muzzle's face, in the gun's local frame, metres. */
    origin: IAutoMovieVector3;

    /** The bore's outward unit direction in the gun's local frame. */
    direction: IAutoMovieVector3;

    /**
     * Muzzle velocity at launch, metres per second, positive.
     *
     * @exclusiveMinimum 0
     */
    speed: number;

    /**
     * Round-shot diameter, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    calibre: number;
  }

  /** Optional wheel roll coupled to running the carriage forward into battery. */
  export interface IRecoilWheels<Link extends string> {
    /** Left wheel spin link (e.g. `"leftSpin"`). */
    left: Link;

    /** Right wheel spin link (e.g. `"rightSpin"`). */
    right: Link;

    /**
     * Wheel diameter, metres, positive (57 in on M1841 field carriage).
     *
     * @exclusiveMinimum 0
     */
    diameter: number;
  }

  /** Optional smooth run-up returning the carriage from recoil to battery. */
  export interface IRecoilRunUp<Link extends string> {
    /** Film second when run-up starts, at or after `recoilEnd`. */
    start: number;

    /** Film second when the carriage is back in battery, strictly after `start`. */
    end: number;

    /** Optional wheel spin links rolled forward by the run-up arc length. */
    wheels?: IRecoilWheels<Link>;
  }

  /** Optional laid elevation held constant across recoil and run-up. */
  export interface IRecoilElevation<Link extends string> {
    /** Elevation or screw link held fixed (e.g. `"elevation"` or `"screw"`). */
    link: Link;

    /** Joint value in the link's unit (degrees for elevation or screw). */
    angle: number;
  }

  /** Inputs for {@link recoil}. */
  export interface IRecoilProps<Link extends string> {
    /** The cannon entity, e.g. from `AutoMovieCoreEntity.fromModel(gun)`. */
    entity: IAutoMovieEntity<Link>;

    /** The cannon's fixed world placement at battery. */
    placement: IAutoMovieRigidTransform;

    /**
     * The recoil slider track, directly from `AutoMovieArchetypeCannon.recoil(gun, start)`.
     */
    recoil: IAutoMovieMotionProp.ITrack<Link>;

    /** Optional laid elevation held through the recoil and run-up. */
    elevation?: IRecoilElevation<Link>;

    /** Optional smooth minimum-jerk run-up returning the piece to battery. */
    runUp?: IRecoilRunUp<Link>;
  }

  /** Failure causes reported by {@link recoil}. */
  export type RecoilCause = "track" | "pose" | "runUp";

  /** Prepared carriage recoil-and-run-up plan with film-clock cues. */
  export interface IRecoilPlan<
    Link extends string,
  > extends IAutoMovieMotionEntityPlan<Link> {
    /** Film second when the braked recoil settles to rest. */
    readonly recoilEnd: number;

    /** Total carriage recoil travel in metres. */
    readonly recoilTravel: number;

    /** Film second when the carriage returns to battery, or null without run-up. */
    readonly runUpEnd: number | null;
  }

  /** Level ground plane and impact response for round-shot ricochet. */
  export interface IGround {
    /** Ground elevation in world metres; `0` when absent. */
    height?: number;

    /**
     * Normal coefficient of restitution. Required because turf
     * hardness varies by scene.
     *
     * @minimum 0
     * @maximum 1
     */
    restitution: number;

    /**
     * Nonnegative Coulomb friction coefficient; `0` when absent.
     *
     * @minimum 0
     */
    friction?: number;
  }

  /** One resolved ground bounce of a round shot. */
  export interface IBounce {
    /** One-based bounce ordinal (`1`, `2`, ...). */
    readonly index: number;

    /** Film second of the ground impact. */
    readonly time: number;

    /** Entity root position in world metres at the impact instant. */
    readonly position: IAutoMovieVector3;

    /** Outgoing world velocity immediately after rebound, metres per second. */
    readonly velocity: IAutoMovieVector3;
  }

  /** Inputs for {@link shot}. */
  export interface IShotProps<Link extends string> {
    /** The round-shot entity (e.g. `AutoMovieArchetypeStageRoundProp`). */
    entity: IAutoMovieEntity<Link>;

    /** The cannon's world placement at the firing instant. */
    placement: IAutoMovieRigidTransform;

    /**
     * Gun-local launch geometry and speed, directly from
     * `AutoMovieArchetypeCannon.launch(gun, state).value`.
     */
    launch: ILaunch;

    /** Film second of ignition and muzzle departure (e.g. `pullLanyard` `strokeEnd`). */
    start: number;

    /**
     * Positive flight duration prepared on the film clock, seconds.
     *
     * @exclusiveMinimum 0
     */
    duration: number;

    /** Level ground plane and rebound parameters. */
    ground: IGround;

    /** Optional override muzzle speed in metres per second; defaults to `launch.speed`. */
    muzzleSpeed?: number;

    /** Gravity vector in metres per second squared; defaults to `AutoMovieCoreGravity.down()`. */
    gravity?: IAutoMovieVector3;

    /** Optional shot mass in kilograms for spin-friction coupling when `ground.friction > 0`. */
    mass?: number;
  }

  /** Failure causes reported by {@link shot}. */
  export type ShotCause = "duration" | "launch" | "ground" | "gravity" | "mass";

  /** Prepared bouncing round-shot trajectory with O(1) direct time sampling. */
  export interface IShotPlan<
    Link extends string,
  > extends IAutoMovieMotionEntityPlan<Link> {
    /** Resolved world-space launch origin, unit direction, speed and calibre. */
    readonly launch: ILaunch;

    /** Ground bounces in film-second order, matching `bounce1`, `bounce2`, ... instants. */
    readonly bounces: readonly IBounce[];
  }

  /**
   * Prepare a field gun's closed-form carriage recoil and optional run-up back
   * into battery.
   *
   * Reuses the braked recoil track from `AutoMovieArchetypeCannon.recoil`
   * (Gibbon 1860, p. 272; 1861 Ordnance Manual momentum speed `m_shot v / m_gun`)
   * and evaluates `pose(t)` in O(1) over piecewise polynomials. Publishes
   * `fire`, `recoilEnd`, and (when `runUp` is given) `runUpStart` and
   * `inBattery` on the film clock.
   *
   * @param props The cannon entity, placement, recoil track and optional elevation and run-up.
   * @returns The articulated carriage plan or a typed track, pose or run-up refusal.
   * @mechanics delegated
   */
  export function recoil<Link extends string>(
    props: IRecoilProps<Link>,
  ): IAutoMovieResult<
    IRecoilPlan<Link>,
    IAutoMovieMotionProp.IError<RecoilCause>,
    IAutoMovieMotionEntityPlan<Link> | null
  > {
    return prepareCannonRecoil<Link>(props);
  }

  /**
   * Prepare a bouncing round-shot trajectory launched from a cannon's muzzle.
   *
   * Reuses the gun-local muzzle frame, velocity and calibre from
   * `AutoMovieArchetypeCannon.launch` and solves exact parabolas and ground
   * impacts once during preparation via `AutoMovieCoreMotionBallistic.prepare`
   * with Magnus lift disabled (pure closed-form legs, solid-sphere gyration
   * `2/5` when ground friction is nonzero). Sampling `pose(t)`, `root(t)` and
   * `rate(t)` is pure and order-independent. Publishes `launch` and `bounce1`,
   * `bounce2`, ... on the film clock.
   *
   * @param props The round-shot entity, cannon placement, launch, timing and ground plane.
   * @returns The bouncing shot plan or a typed launch, ground, gravity, mass or duration refusal.
   * @mechanics delegated
   */
  export function shot<Link extends string>(
    props: IShotProps<Link>,
  ): IAutoMovieResult<
    IShotPlan<Link>,
    IAutoMovieMotionProp.IError<ShotCause>,
    null
  > {
    return prepareCannonShot<Link>(props);
  }
}
