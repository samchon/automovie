import type {
  IAutoMovieRigLink,
  IAutoMovieRigMass,
  IAutoMovieRigMaterial,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readResponse } from "../internal/impact/readResponse";
import { resolveImpact } from "../internal/impact/resolveImpact";
import { assumeLinkMass } from "../internal/influence/assumeLinkMass";

/** Find the speeds after bodies have met. */
export namespace AutoMoviePhysicsImpact {
  /** What is asked. */
  export interface IProps {
    /** The bodies that can answer the impact. */
    readonly bodies: readonly IBody[];

    /** Everything that touches at this second, meeting or resting. */
    readonly touches: readonly ITouch[];

    /** What holds bodies or links together through the impact or from it on. */
    readonly joins: readonly IJoin[];

    /** Pushes that are stated for this second. */
    readonly pushes: readonly IPush[];

    /** Speeds that are wanted afterwards, or `null` when none are. */
    readonly wanted: IWanted | null;
  }

  /** One body at the second of the impact, in world axes. */
  export interface IBody {
    /** Number of the body. */
    readonly body: number;

    /** Its links, a parent before its children. */
    readonly links: readonly ILink[];

    /**
     * `keeps` for a root that is fixed or led by something that nothing here can
     * stop.
     */
    readonly root: "answers" | "keeps";

    /** What its joints let move, from the root outward. */
    readonly freedoms: readonly IFreedom[];
  }

  /** One link with its mass and its speed before the impact. */
  export interface ILink {
    /** Its origin, metres. */
    readonly origin: IAutoMovieVector3;

    /** Kilograms, or `null` when it is unknown. */
    readonly mass: number | null;

    /** Its centre of mass, metres. */
    readonly centre: IAutoMovieVector3;

    /** xx, yy, zz, yz, zx, xy of its inertia about that centre, kg m squared. */
    readonly inertia: Float64Array;

    /** Speed of its origin before, metres per second. */
    readonly linear: IAutoMovieVector3;

    /** Its turning speed before, degrees per second. */
    readonly angular: IAutoMovieVector3;
  }

  /** One axis of a joint. */
  export interface IFreedom {
    /** Number of the first link that it moves. */
    readonly link: number;

    /** Number of the last link that it moves. */
    readonly last: number;

    /** Whether it turns or slides. */
    readonly turns: boolean;

    /** Its unit axis. */
    readonly axis: IAutoMovieVector3;

    /** A point on the axis, metres. */
    readonly place: IAutoMovieVector3;

    /** `least` and `most` stand at a bound and move only away from it. */
    readonly state: "free" | "stiff" | "least" | "most";
  }

  /** Two links that touch at one point. */
  export interface ITouch {
    /** Number of the statement that names the touch, or -1. */
    readonly statement: number;

    /** One side. */
    readonly a: ISide;

    /** The other side. */
    readonly b: ISide;

    /** Where, metres. */
    readonly point: IAutoMovieVector3;

    /** Unit direction from `a` to `b`. */
    readonly normal: IAutoMovieVector3;

    /** What the touch does, or `null` when both go through each other. */
    readonly response: IResponse | null;
  }

  /** A link of a body, by the numbers in this request. */
  export interface ISide {
    /** Number in `bodies`, or -1 for something that nothing can move. */
    readonly body: number;

    /** Number of the link. */
    readonly link: number;

    /** Whether the touch changes its motion. False lets it go on as it was. */
    readonly answers: boolean;
  }

  /** The answer of a pair, as its materials or the author state it. */
  export interface IResponse {
    /**
     * Coefficient of friction of a touch that holds, and of one whose sides arrive
     * without a slip.
     *
     * @minimum 0
     */
    readonly friction: number;

    /**
     * Coefficient of friction of a touch that slides, and of one whose sides arrive with
     * a slip. Absent, `friction` counts for both. It is never above it.
     *
     * @minimum 0
     */
    readonly sliding?: number;

    /**
     * Share of the closing speed with which they part.
     *
     * @minimum 0
     */
    readonly restitution: number;

    /**
     * Whether the author stated the restitution. It is then reached exactly.
     * Otherwise it is that of materials: the push of the rebound is this share of the
     * push that stopped both, so that no energy appears.
     */
    readonly stated: boolean;

    /**
     * Metres by which both together give way for each newton, or `null` when it is
     * unknown. It gives the length of the touch and never changes a speed.
     */
    readonly compliance: number | null;

    /**
     * How both together give way when that was measured under a flat face, in place of
     * `compliance`. Absent or `null`, nothing was measured. It tells on how wide a patch
     * a round body lies, and never changes a speed.
     */
    readonly pressed?: IAutoMovieRigMaterial.IPressed | null;
  }

  /** Two surfaces that meet, with what the author states of them. */
  export interface IPair {
    /** Material of one side, or `null` when it names none. */
    readonly a: IAutoMovieRigMaterial | null;

    /** Material of the other side, or `null`. */
    readonly b: IAutoMovieRigMaterial | null;

    /**
     * Stated coefficient of friction. Absent, that of the materials.
     *
     * @minimum 0
     */
    readonly friction?: number;

    /**
     * Stated share of the closing speed with which they part. Absent, that of the
     * materials.
     *
     * @minimum 0
     */
    readonly rebound?: number;
  }

  /** Directions in which two links are held to each other. */
  export interface IJoin {
    /** Number of the relation, or -1 for a loop of a rig. */
    readonly statement: number;

    /** One side. */
    readonly a: ISide;

    /** The other side. */
    readonly b: ISide;

    /** Point of the join, metres. */
    readonly point: IAutoMovieVector3;

    /** Held directions, six numbers each: three of a turn, three of a way. */
    readonly rows: Float64Array;

    /** Speed of `b` against `a` in each row afterwards, radians or metres per second. */
    readonly speeds: Float64Array;
  }

  /** A push at this second. */
  export interface IPush {
    /** The link that it meets. */
    readonly on: ISide;

    /** Where, metres. */
    readonly point: IAutoMovieVector3;

    /** Newton seconds. */
    readonly impulse: IAutoMovieVector3;

    /** Newton metre seconds beside that of the push, or `null` for none. */
    readonly moment: IAutoMovieVector3 | null;
  }

  /**
   * What a struck body shall do afterwards. The speeds of the side `a` of its touch are
   * then not read.
   */
  export interface IWanted {
    /** Number of the touch by which it is struck. */
    readonly touch: number;

    /** Speed of the centre of mass of `b` afterwards, metres per second. */
    readonly linear: IAutoMovieVector3;

    /** Its turning speed afterwards, degrees per second, or `null` when free. */
    readonly angular: IAutoMovieVector3 | null;
  }

  /** What follows. */
  export interface IImpact {
    /** Speeds afterwards, in the order of `bodies`. */
    readonly bodies: readonly IAfter[];

    /** What passed through each touch, in the order of `touches`. */
    readonly touches: readonly ITouched[];

    /** Push along each row of each join, newton seconds. */
    readonly joins: readonly Float64Array[];

    /**
     * Energy that was lost, joules. It is negative only by what the author states: a
     * push, a side that does not answer, or a rebound that is reached exactly.
     */
    readonly lost: number;

    /**
     * Speed that the point of `a` must have before the impact so that `wanted`
     * follows, metres per second. It follows from the masses and the pose of `a`, and
     * what `bodies` tells of `a` counts for nothing then. `null` when nothing was
     * wanted, or when no arrival gives it.
     */
    readonly needed: IAutoMovieVector3 | null;
  }

  /** One body afterwards. */
  export interface IAfter {
    /** Speed of the origin of its root link, metres per second. */
    readonly linear: IAutoMovieVector3;

    /** Turning speed of its root link, degrees per second. */
    readonly angular: IAutoMovieVector3;

    /** Speed of each freedom, degrees or metres per second. */
    readonly rates: Float64Array;
  }

  /** What one touch did. */
  export interface ITouched {
    /** Push on `b`, newton seconds. */
    readonly impulse: IAutoMovieVector3;

    /** Closing speed along the normal before, metres per second. */
    readonly speed: number;

    /** Speed of `b` along `a` afterwards, metres per second. */
    readonly slip: IAutoMovieVector3;

    /** Whether they stuck, slid, or nothing passed between them. */
    readonly kind: "sticks" | "slides" | "none";

    /** Mass that both sides show each other along the normal, kilograms. */
    readonly mass: number;

    /**
     * Seconds that the touch lasts, or `null` when a side is rigid or unknown. So it is
     * for `pressed`, where it depends on the shape of both sides.
     */
    readonly lasts: number | null;
  }

  /**
   * Resolve all touches of one second together.
   *
   * What the author states about a pair counts before the materials: a stated
   * rebound is reached, a side that does not answer goes on as before, and a pair
   * without a response passes. Otherwise momentum is kept, friction never exceeds
   * its share of the push, and no energy appears.
   *
   * Every joint gives way unless it is stiff. So how much of a body is behind a
   * touch follows from the pose and from which joints are firm, and is no number
   * that somebody sets.
   *
   * With `wanted` it answers the reverse: which arrival of the striking point gives the
   * wanted departure. Which joints give that arrival is not decided here, so a second
   * call with their speeds tells what the striking body does afterwards.
   *
   * Every request has an answer, and what differs from it is told beside. An unknown
   * mass that has to answer is assumed. A wish outside the friction gets the nearest
   * push inside it, and one that no arrival gives is left out. Of two joins that
   * exclude each other the first holds. Touches are resolved together, so their order
   * changes nothing. The cost grows with the freedoms and with the cube
   * of the touches that depend on each other. Nothing is stepped in time.
   */
  export function resolve(
    props: IProps,
  ): IAutoMovieStagingResult<IImpact, IImpact> {
    return resolveImpact(props);
  }

  /**
   * Tell what a pair does where it meets.
   *
   * What the author states counts first, then what the materials say of each other, then
   * the mean of both. It is the answer that the same pair has when both move by
   * themselves. A number that nobody tells is assumed and named by a warning.
   */
  export function respond(
    pair: IPair,
  ): IAutoMovieStagingResult<IResponse, IResponse> {
    return readResponse(pair);
  }

  /**
   * Tell the mass of a link in its own axes: the stated one, or else that of its solids in
   * water, as every solve assumes it. A link without either weighs nothing.
   */
  export function weigh(
    { mass, solids }: Pick<IAutoMovieRigLink, "mass" | "solids">,
  ): IAutoMovieRigMass {
    return mass ?? assumeLinkMass(solids);
  }
}
