import type {
  AutoMovieCoreMotionBallistic,
  AutoMovieCorePhysicalProjectile,
} from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionProp,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareTrebuchetLaunch } from "../../internal/siege/prepareTrebuchetLaunch";
import { prepareWallBreak } from "../../internal/siege/prepareWallBreak";
import type { AutoMovieMotionProp } from "../../primitives/entity/prop/AutoMovieMotionProp";

/**
 * Siege engine entity laws: counterweight trebuchet cock-release-launch with
 * ballistic stone flight and impact-driven wall fracture.
 */
export namespace AutoMovieMotionSiege {
  /** Refusal causes for trebuchet launch preparation. */
  export type TrebuchetCause =
    | "span"
    | "mechanics"
    | "track"
    | "pose"
    | "launch"
    | "aim"
    | "impactPlane"
    | AutoMovieCoreMotionBallistic.FlightLegRefusal
    | AutoMovieCorePhysicalProjectile.PlaneContactRefusal;

  /** Refusal causes for impact-driven wall fracture preparation. */
  export type WallBreakCause =
    | "span"
    | "friction"
    | "fracture"
    | "floor"
    | "velocity-count";

  /** Trebuchet throwing-arm dimensions and masses in SI units and degrees. */
  export interface ITrebuchetMechanics {
    /** Long throwing arm from axle to pouch tip, metres. */
    armLength: number;

    /** Short counterweight arm from axle to counterweight pin, metres. */
    shortArm: number;

    /** Throwing beam mass, kilograms. */
    armMass: number;

    /** Hanging counterweight mass, kilograms. */
    counterweight: number;

    /** Stone projectile mass, kilograms. */
    projectile: number;

    /** Cocked angle of the long arm below level, degrees. */
    cocked: number;

    /** Release angle of the long arm above level, degrees. */
    release: number;
  }

  /** Optional cocking window on the film clock before release. */
  export interface ICockWindow {
    /** Film second when winding the arm down begins. */
    start: number;

    /** Film second when the arm reaches its cocked angle, at or before releaseTime. */
    end: number;
  }

  /** Optional release pin pull track before the arm frees. */
  export interface IPinPull<Link extends string> {
    /** Rig link name of the release pin slider. */
    link: Link;

    /** Film second when pulling the pin starts. */
    start: number;

    /** Film second when the pin clears the catch, at or before releaseTime. */
    end: number;

    /**
     * Positive slider travel in metres.
     *
     * @exclusiveMinimum 0
     */
    travel: number;
  }

  /** Stone launch velocity law: natural arm-tip tangent or targeted ballistic arc. */
  export type ITrebuchetAim =
    | { type: "natural" }
    | {
        type: "target";
        /** World impact point the stone arc passes through, metres. */
        point: IAutoMovieVector3;
        /** Launch elevation above horizontal in degrees; defaults to `90 - release`. */
        elevation?: number;
      };

  /** Fixed plane for exact analytical stone impact detection. */
  export interface IImpactPlane {
    /** Point on the plane in world metres. */
    point: IAutoMovieVector3;

    /** Outward unit normal facing the incoming stone. */
    normal: IAutoMovieVector3;
  }

  /** Inputs for preparing a trebuchet cock-release-launch and stone flight. */
  export interface ITrebuchetProps<
    TrebuchetLink extends string = string,
    StoneLink extends string = string,
  > {
    /** Articulated trebuchet entity. */
    trebuchet: IAutoMovieEntity<TrebuchetLink>;

    /** World placement of the trebuchet base. */
    placement: IAutoMovieRigidTransform;

    /** Single-link stone projectile entity. */
    stone: IAutoMovieEntity<StoneLink>;

    /** Physical dimensions and masses of the trebuchet. */
    mechanics: ITrebuchetMechanics;

    /** Film second at which the release pin frees the arm. */
    releaseTime: number;

    /** Closing film second of the prepared plan. */
    end: number;

    /** Optional wind-down cocking interval before release. */
    cock?: ICockWindow;

    /** Optional release pin pull before release. */
    pin?: IPinPull<TrebuchetLink>;

    /** Throwing arm link id; `"arm"` when omitted. */
    armLink?: TrebuchetLink;

    /** Pouch site id riding the throwing arm; `"pouch"` when omitted. */
    pouchSite?: string;

    /** Natural arm-tip release or targeted ballistic aim; `"natural"` when omitted. */
    aim?: ITrebuchetAim;

    /** Optional fixed target wall plane for exact analytical impact detection. */
    impactPlane?: IImpactPlane;

    /** World height of the level floor in metres; `0` when omitted. */
    floor?: number;

    /** Stone collision radius in metres; `0` when omitted. */
    stoneRadius?: number;
  }

  /** Stone state at the exact release instant. */
  export interface ILaunchCue {
    /** Film second when the stone leaves the pouch. */
    readonly time: number;

    /** World launch position in metres. */
    readonly position: IAutoMovieVector3;

    /** World launch velocity in metres per second. */
    readonly velocity: IAutoMovieVector3;

    /** Throwing arm angular rate at release, degrees per second. */
    readonly angularRate: number;
  }

  /** Stone state at exact analytical plane contact. */
  export interface IImpactCue {
    /** Film second of first contact. */
    readonly time: number;

    /** World contact position in metres. */
    readonly position: IAutoMovieVector3;

    /** Incoming world velocity in metres per second. */
    readonly velocity: IAutoMovieVector3;
  }

  /** Prepared trebuchet articulation, ballistic stone flight and impact cues. */
  export interface ITrebuchetPlan<
    TrebuchetLink extends string = string,
    StoneLink extends string = string,
  > {
    /** Articulated trebuchet entity plan (O(1) pose evaluation). */
    readonly trebuchet: IAutoMovieMotionEntityPlan<TrebuchetLink>;

    /** Stone entity plan riding the pouch until launch, then flying ballistically. */
    readonly stone: IAutoMovieMotionEntityPlan<StoneLink>;

    /** Exact stone release cue. */
    readonly launch: ILaunchCue;

    /** Exact analytical wall impact cue when `impactPlane` is struck first, else null. */
    readonly impact: IImpactCue | null;

    /** Exact analytical floor contact cue when the stone hits the floor first, else null. */
    readonly floorContact: IImpactCue | null;

    /** Sorted film-clock instants across trebuchet and stone. */
    readonly instants: readonly IAutoMovieMotionEntityPlan.IInstant[];
  }

  /** Inputs for breaking a convex wall prop at a projectile impact cue. */
  export interface IWallBreakProps<WallLink extends string = string> {
    /** Intact rigid wall entity plan covering `impact.time`. */
    wall: IAutoMovieMotionEntityPlan<WallLink>;

    /** Convex hull corners and fracture sites in wall model metres. */
    geometry: AutoMovieMotionProp.IFractureGeometry;

    /** Projectile impact cue triggering the fracture. */
    impact: IImpactCue;

    /** Level ground height in world metres. */
    floor: number;

    /** Closing film second after `impact.time`. */
    end: number;

    /** Kinetic ground friction for post-landing shard slides; `0.55` when omitted. */
    friction?: number;

    /** Outward shard scatter speed scale in m/s when `velocities` is omitted. */
    scatterSpeed?: number;

    /** Optional explicit world velocities per shard in site order. */
    velocities?: readonly IAutoMovieVector3[];
  }

  /** Prepared impact-driven convex wall fracture with ballistic fall and ground slide. */
  export interface IWallBreakPlan {
    /** Underlying native `AutoMovieMotionProp.fracture` plan. */
    readonly fracture: AutoMovieMotionProp.IFracturePlan;

    /** The `fracture` cue on the film clock, coinciding with `impact.time`. */
    readonly instant: Readonly<IAutoMovieMotionEntityPlan.IInstant>;

    /** Closing film second of the prepared span. */
    readonly end: number;

    /** First floor-contact cue of each shard in site order. */
    readonly contacts: readonly Readonly<IAutoMovieMotionEntityPlan.IInstant>[];

    /** Read shard placements at film second `t`, or null before `impact.time`. */
    at(
      t: number,
    ): readonly AutoMovieMotionProp.IFracturePiecePlacement[] | null;
  }

  /**
   * Prepare an articulated trebuchet cock-release-launch coupled with its
   * closed-form ballistic stone flight and optional analytical wall impact.
   *
   * @param props Trebuchet entity, placement, stone, mechanics and timing.
   * @returns The prepared trebuchet and stone entity plans and impact cues,
   *   or typed refusal findings.
   * @mechanics delegated
   */
  export function trebuchet<
    TrebuchetLink extends string,
    StoneLink extends string,
  >(
    props: ITrebuchetProps<TrebuchetLink, StoneLink>,
  ): IAutoMovieResult<
    ITrebuchetPlan<TrebuchetLink, StoneLink>,
    IAutoMovieMotionProp.IError<TrebuchetCause>,
    null
  > {
    return prepareTrebuchetLaunch(props);
  }

  /**
   * Break a convex wall prop at a projectile impact cue using
   * `AutoMovieMotionProp.fracture`, preparing per-shard ballistic drops and
   * friction slides onto the level floor.
   *
   * @param props Wall plan, convex partition geometry, impact cue, floor and span.
   * @returns The prepared fracture and shard trajectory reader, or typed findings.
   * @mechanics delegated
   */
  export function wallBreak<WallLink extends string>(
    props: IWallBreakProps<WallLink>,
  ): IAutoMovieResult<
    IWallBreakPlan,
    IAutoMovieMotionProp.IError<WallBreakCause>,
    null
  > {
    return prepareWallBreak(props);
  }
}
