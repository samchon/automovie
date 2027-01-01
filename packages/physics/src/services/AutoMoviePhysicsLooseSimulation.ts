import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieRigMaterial,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagedLoose,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { SAME } from "../internal/loose-simulation/SAME";
import { compareInstants } from "../internal/loose-simulation/compareInstants";
import { simulateLoose } from "../internal/loose-simulation/simulateLoose";
import type { AutoMoviePhysicsFlight } from "./AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsImpact } from "./AutoMoviePhysicsImpact";
import type { AutoMoviePhysicsInfluenceMeasuring } from "./AutoMoviePhysicsInfluenceMeasuring";
import type { AutoMoviePhysicsInfluencePreparing } from "./AutoMoviePhysicsInfluencePreparing";

/** Move what has its own mechanics: cords, sheets, soft bodies, falling things. */
export namespace AutoMoviePhysicsLooseSimulation {
  /** What is asked. */
  export interface IProps {
    /** Bodies with loose parts or with a root that goes free. */
    readonly bodies: readonly IBody[];

    /** Links whose movement is finished, by their solids. They lead and never answer. */
    readonly led: readonly ILed[];

    /** What is held to what for a time. */
    readonly holds: readonly IHold[];

    /** Fitted world targets for the particles of a sheet, in declaration order. */
    readonly supports?: readonly ISupport[];

    /** End of a fitted support in the same continued group, exactly at the interval start. */
    readonly releasedSupportAt?: number;

    /** What keeps two places from going farther apart than a length allows. Absent, nothing. */
    readonly strands?: readonly IStrand[];

    /**
     * What pairs do. A pair in no entry follows its materials, but for two: a loose part meets itself only
     * where an entry names it on both sides, and of two sheets of which one is stated to lie on the other the upper one
     * follows the lower one, which does not answer.
     */
    readonly contacts: readonly IContact[];

    /** Cuts and new rest shapes. */
    readonly changes: readonly IChange[];

    /** Coordinates of loose joints that keep the value of the begin for a time. */
    readonly locks?: readonly ILock[];

    /** Coordinates of loose joints that work toward a played motion. Absent, none does. */
    readonly drives?: readonly IDrive[];

    /**
     * What acts beside weight on everything that is moved here: on free bodies, on links behind
     * loose joints and on loose parts. A frame on something that is not moved here is given by
     * its movement.
     */
    readonly laws: readonly AutoMoviePhysicsInfluencePreparing.ILaw[];

    /** Acceleration of free fall, metres per second squared. */
    readonly gravity: IAutoMovieVector3;

    /** Errors that count as met. */
    readonly tolerance: IAutoMovieTolerance;

    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * The state at the begin. A part made of points without one begins as its rig lays it, at what holds
     * it and with the speed of that. `settled` lets everything come to rest first under what holds at the
     * first second, which is a search and belongs into the making of an asset. An {@link ISettledStart}
     * settles from the given initial states instead of laying those parts at the origin.
     */
    readonly start: "settled" | ISettledStart | readonly IState[];

    /**
     * Seconds that sheets and volumes get at most to settle, once all holds are shut. They then begin as they stand, which
     * is told. By default half a second. Cords and bodies on joints are waited for by their own fall.
     *
     * @exclusiveMinimum 0
     */
    readonly settling?: number;

    /**
     * Counted operations after which everything stands where it then is, which is told. A
     * clock is never asked, so every machine ends at the same place.
     *
     * @exclusiveMinimum 0
     */
    readonly most: number;
  }

  /** One body. */
  export interface IBody {
    /** Number of the body. */
    readonly body: number;

    /** Its rig. */
    readonly rig: IAutoMovieResolvedRig;

    /** Numbers of its loose parts that are moved here. */
    readonly loose: readonly number[];

    /** The movement that places its root and its joints, or `null` when it is free. */
    readonly pieces: IAutoMovieResolvedPieces | null;

    /**
     * Its mass over time when it is free. Empty when it is led, and wherever the masses of its links
     * shall tell it, at each second as `moves` moves them.
     */
    readonly shape: readonly AutoMoviePhysicsFlight.IShape[];

    /**
     * Movement of each link against the link that is moved here and carries it, in the order of the
     * links, where something leads a joint between both. What carries it is the root of a free body, or
     * the link behind the last loose joint on the way to it. A link without one stands there as at the
     * begin. The push that such a movement needs comes from inside the body, so its common centre of
     * mass goes on as before.
     */
    readonly moves?: readonly (AutoMoviePhysicsInfluencePreparing.IMove | null)[];
  }

  /** A solid that is led, or a link without one that only carries something. */
  export interface ILed {
    /** Number of the body. */
    readonly body: number;

    /** Number of the link. */
    readonly link: number;

    /** The solid in the frame of the link, or `null` for a link that nothing meets. */
    readonly solid: IAutoMovieRigSolid | null;

    /** Its material, or `null` when it is unknown. */
    readonly material: IAutoMovieRigMaterial | null;

    /**
     * Metres that the solid keeps at least between itself and the middle of cords, sheets and volumes that touch
     * it. What is thicker keeps half of its own thickness. Absent or 0, everything does. A pair that passes keeps none.
     *
     * @minimum 0
     */
    readonly clearance?: number;

    /** Movement of the link in the world. */
    readonly move: AutoMoviePhysicsInfluencePreparing.IMove;
  }

  /** Motion that supports a sheet while its holds and contacts still act. */
  export interface ISupport {
    /** Number of the statement, or -1 for a fit declared on the body. */
    readonly statement: number;

    /** Number of the body. */
    readonly body: number;

    /** Index in the rig's loose parts. */
    readonly part: number;

    /** Full support interval in seconds, including across continuations. */
    readonly during: IAutoMovieMotionInterval;

    /**
     * Seconds to draw the incoming motion to the targets. Omit for an already fitted sheet.
     *
     * @minimum 0
     */
    readonly closes?: number;

    /** World xyz metres in sheet particle order, or null when the fit failed. */
    readonly read: ReadSupport;
  }

  /** Read the fitted positions on the requested side of a cut. */
  export type ReadSupport = (second: number, side: "before" | "after") => Float64Array | null;

  /** Two ends that are held to each other. */
  export interface IHold {
    /** Number of the relation. */
    readonly statement: number;

    /** Seconds. */
    readonly during: IAutoMovieMotionInterval;

    /** One end. */
    readonly a: IEnd;

    /** The other end, in whose axes `directions` and `rows` are stated. */
    readonly b: IEnd;

    /** Held directions as unit vectors, up to three. */
    readonly directions: Float64Array;

    /** Whether they keep the turn against each other that they have at the begin of the hold. */
    readonly turns: boolean;

    /** What else is held at a value or stays between two, up to six numbers with those above. */
    readonly rows?: readonly IRow[];

    /**
     * Seconds from its begin in which two ends that stand apart are drawn together, such as those of a seam or a
     * lace. Where everything settles first, they are shut when it has. Absent or 0, they have met.
     *
     * @minimum 0
     */
    readonly closes?: number;

    /** Pull at which it lets go, newtons, or `null`. */
    readonly breaks: number | null;
  }

  /** One of the six numbers of the first end of a hold in the axes of the second one. */
  export interface IRow {
    /** Which number: 0 to 2 are its place, metres, and 3 to 5 its turn as one vector, degrees. */
    readonly axis: 0 | 1 | 2 | 3 | 4 | 5;

    /** Least value over time, or `null`. With the same number as `most` it is held there. */
    readonly least: IAutoMovieStagedCurve | null;

    /** Greatest value over time, or `null`. */
    readonly most: IAutoMovieStagedCurve | null;
  }

  /**
   * A way through some places that is never longer than a length, such as a rope that does not stretch.
   *
   * It has no mass and meets nothing. While it is slack it does nothing. Taut it pulls with one force along all
   * of the way, and slides without friction through the places between its ends.
   */
  export interface IStrand {
    /** Number of the statement. */
    readonly statement: number;

    /** Seconds. */
    readonly during: IAutoMovieMotionInterval;

    /** The place at which it begins. */
    readonly a: IEnd;

    /** The place at which it ends. */
    readonly b: IEnd;

    /** The places between both, in order. */
    readonly over: readonly IEnd[];

    /** Greatest length of the way over time, metres. */
    readonly length: IAutoMovieStagedCurve;

    /** Pull at which it parts, newtons, or `null`. */
    readonly breaks: number | null;
  }

  /** An end of a hold. */
  export type IEnd = AutoMoviePhysicsInfluencePreparing.IFramePoints | IEndAlong | IEndMade | AutoMoviePhysicsInfluencePreparing.IFrameOnLink;

  /**
   * An end that a rule places from others, as a frame of a law. What pulls it reaches each of its carriers by its share.
   *
   * It turns with its carriers as its rule says: a mean by their mean turn, an aimed frame by where its carrier and its
   * target lie, and that of a common mass not at all. A moment on it reaches them by the work that it does there. What
   * the world tells of such a frame, or a member that carries nothing, bears its part of the moment.
   */
  export interface IEndMade {
    /** The variant. */
    readonly type: "made";

    /**
     * What it is placed from, in the order that its rule names. In a mean and among masses only the ratios of the weights
     * count, and at least one is positive. Beside the other rules 0 only places the end and carries nothing.
     */
    readonly members: readonly { readonly end: IEnd; readonly weight: number }[];

    /** How it is placed. Absent, at the weighted mean of its members, with the attitude nearest to theirs. */
    readonly rule?: AutoMoviePhysicsInfluencePreparing.IFrameMade.Rule;

    /** The end against the frame that the rule places. */
    readonly at: IAutoMovieRigidTransform;
  }

  /**
   * A place at a length along a cord, which runs through it as that length changes: a rope that a hand takes up, a cable
   * that a drum lets out.
   *
   * Its axes are those of the part at rest, turned with the direction of the cord there by the least turn. The points of
   * a cord do not tell its twist, so it is the one that it had there at rest.
   */
  export interface IEndAlong {
    /** The variant. */
    readonly type: "along";

    /** Number of the body. */
    readonly body: number;

    /** Number of the cord among its loose parts. */
    readonly part: number;

    /** Metres of the cord without a strain from its first point to the place, over time. */
    readonly at: IAutoMovieStagedCurve;
  }

  /** What two groups do where they meet. */
  export interface IContact {
    /** Number of the statement. */
    readonly statement: number;

    /** One group. */
    readonly a: readonly IPart[];

    /** The other group. */
    readonly b: readonly IPart[];

    /** Seconds. */
    readonly during: IAutoMovieMotionInterval;

    /**
     * What happens: they pass, they stay together where they first touch, they answer with
     * the given numbers, or they meet as their materials say.
     */
    readonly response: "passes" | "sticks" | AutoMoviePhysicsImpact.IResponse | IMeets;

    /**
     * The only group whose motion the touch changes. The other one goes on as if nothing had met it, and
     * receives no load. Absent, both answer. It counts only for a pair that answers or meets.
     */
    readonly moves?: "a" | "b";

    /**
     * Force against the motion through the other while both overlap, newtons, or
     * `null` for none. It counts only for a pair that passes.
     *
     * @minimum 0
     */
    readonly resists: number | null;

    /**
     * Pull at which a pair that sticks lets go, newtons, or `null` for never.
     *
     * @exclusiveMinimum 0
     */
    readonly breaks: number | null;
  }

  /** A touch of which the author tells some numbers, and the materials the rest. */
  export interface IMeets {
    /** The variant. */
    readonly type: "meets";

    /**
     * Coefficient of friction, for a touch that holds and for one that slides. Absent, that of
     * the materials.
     *
     * @minimum 0
     */
    readonly friction?: number;

    /**
     * Share of the closing speed with which they part. It is reached exactly. Absent, the
     * materials tell it.
     *
     * @minimum 0
     */
    readonly restitution?: number;
  }

  /** A link or a loose part of a body. */
  export interface IPart {
    /** Number of the body. */
    readonly body: number;

    /** Number of the link, or `null`. */
    readonly link: number | null;

    /** Number of the loose part, or `null`. Both `null` mean the whole body. */
    readonly loose: number | null;

    /** Ids of the only solids of the link that a contact means. Absent, all of them. */
    readonly solids?: readonly string[];
  }

  /** A coordinate of a loose joint that stands. What stops it is a push within the body. */
  export interface ILock {
    /** Number of the statement. */
    readonly statement: number;

    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate in the rig of the body. */
    readonly coordinate: number;

    /** Seconds. */
    readonly during: IAutoMovieMotionInterval;
  }

  /** A coordinate of a loose joint that works toward a played motion within a strength. */
  export interface IDrive {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate in the rig of the body. */
    readonly coordinate: number;

    /** Seconds. */
    readonly during: IAutoMovieMotionInterval;

    /** The played motion, degrees or metres. */
    readonly wanted: IAutoMovieStagedCurve;

    /**
     * Greatest push toward greater values, newton metres or newtons. Infinity where nobody states a
     * strength, which is told.
     *
     * @minimum 0
     */
    readonly raising: number;

    /**
     * The same toward smaller values.
     *
     * @minimum 0
     */
    readonly lowering: number;

    /**
     * Newton metres for each radian, or newtons for each metre, and the same for each second. `null` where
     * it follows as closely as its strength allows.
     */
    readonly yields: { readonly stiffness: number; readonly damping: number } | null;
  }

  /** Something that changes a loose part itself. */
  export type IChange = ICut | IEdge | IShaped;

  /**
   * A straight edge that cuts a cord or a sheet wherever it passes through it. A volume and a part of joints are divided
   * before they move, so there the surface that it sweeps is stated as {@link ICut}.
   */
  export interface IEdge {
    /** The variant. */
    readonly type: "edge";

    /** Number of the statement. */
    readonly statement: number;

    /** The part. */
    readonly part: IPart;

    /** One end of the edge in the frame that `move` moves, metres. */
    readonly from: IAutoMovieVector3;

    /** The other end. */
    readonly to: IAutoMovieVector3;

    /** Movement of the edge in the world. */
    readonly move: AutoMoviePhysicsInfluencePreparing.IMove;

    /** Seconds in which it cuts. */
    readonly during: IAutoMovieMotionInterval;
  }

  /**
   * A cut that runs through a part on a known line.
   *
   * A cord parts at points, a sheet along sides and a volume at faces, each when the line has passed it. A part of joints
   * parts at the joint nearest to the cut, and how far off that is, is told.
   */
  export interface ICut {
    /** The variant. */
    readonly type: "cut";

    /** Number of the statement. */
    readonly statement: number;

    /** The part. */
    readonly part: IPart;

    /** Places of the cut in the rest shape, x, y, z in turn, metres. */
    readonly path: Float64Array;

    /** Second at which it passes each place, rising. */
    readonly seconds: Float64Array;

    /**
     * The way along which the line is led through the matter, metres in the rest shape, so that the cut is the surface
     * that it sweeps. Absent, it goes through the whole thickness of a cord or a sheet, and into a volume square
     * to the nearest surface and through all of it, which is told.
     */
    readonly into?: IAutoMovieVector3;
  }

  /** Another rest shape that is reached over a time. */
  export interface IShaped {
    /** The variant. */
    readonly type: "shape";

    /** Number of the statement. */
    readonly statement: number;

    /** The part. */
    readonly part: IPart;

    /** The new rest places of all points, metres. */
    readonly rest: Float64Array;

    /** Seconds. */
    readonly during: IAutoMovieMotionInterval;
  }

  /** Settle to static equilibrium starting from authored initial states. */
  export interface ISettledStart {
    /** The variant. */
    readonly type: "settled";

    /**
     * Initial states used as the starting poses for settling. Free rigid bodies listed here
     * begin at their authored pose instead of the world origin; parts omitted here are laid
     * as under `"settled"`.
     */
    readonly states: readonly IState[];
  }

  /** Everything that a later second needs of one part. */
  export interface IState {
    /** The part. */
    readonly part: IPart;

    /** Place of each point, or place and attitude of a free root. */
    readonly places: Float64Array;

    /** Speed of each point, or speed and turning speed of a free root. */
    readonly speeds: Float64Array;

    /** The changed rest shape, or `null` when it is that of the rig. */
    readonly rest: Float64Array | null;

    /**
     * What else the next step needs, such as the places at which surfaces hold to each
     * other. It is handed on as it is and means nothing outside. Empty at a begin that
     * goes on from no other request.
     */
    readonly memory: Float64Array;

    /**
     * Links of a loose part of joints that came off, for good. They go on as bodies of their own with what
     * hangs on them, and their place and attitude stand in `places` as before. Absent, none did.
     */
    readonly parted?: readonly IPartedLink[];

    /**
     * Numbers of the couplings of the rig that were loops and opened, for good. Absent, none did.
     */
    readonly opened?: readonly number[];
  }

  /** A link that came off its joint. */
  export interface IPartedLink {
    /** Number of the link. */
    readonly link: number;

    /** The last value of each coordinate of its joint, degrees or metres. What is coupled to them goes on to read it. */
    readonly values: Float64Array;
  }

  /** One instantaneous contribution to the average force on a link. */
  export interface IImpulse {
    /** Index of the force interval that contains this contribution, including its right endpoint. */
    readonly frame: number;

    /** Time of the impact in seconds. */
    readonly second: number;

    /** Newton seconds in world axes, received by the link. */
    readonly impulse: IAutoMovieVector3;
  }

  /** Frame averages and the impulses already included in them, in time order. */
  export interface ILoad extends AutoMoviePhysicsInfluenceMeasuring.IApplied {
    /** To integrate displacement, replace each impulse's uniform share by its value at its own second. */
    readonly impulses: readonly IImpulse[];
  }

  /** The movement that was found. */
  export interface ISimulated {
    /** Stored states of the loose parts, in the order of `bodies`. */
    readonly loose: readonly (readonly IAutoMovieStagedLoose[])[];

    /** Movement of free roots and of loose joints, by body. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /**
     * What the led bodies receive, their own loose links included. What a loose joint hands on inside of
     * its body is not among them, because these links belong to the mass of the body.
     */
    readonly loads: readonly ILoad[];

    /**
     * How hard each led body is pushed by all of these loads together, in rising order of the bodies. One
     * without an entry got nothing, so its movement stands as it is. Of the others whoever knows their
     * weight tells whether it shifts their balance, and only then has to move them again and to ask twice.
     */
    readonly pushed: readonly IPushed[];

    /**
     * Impacts, holds that let go, links that came off, and parts that were cut or torn, in order of time. Of a cut
     * the first place at which it opens is one, and of a cord each tear.
     */
    readonly events: readonly IEvent[];

    /** State at the end, from which a later request goes on. */
    readonly end: readonly IState[];

    /** Greatest depth at which two things still overlap at a step, metres. */
    readonly depth: number;

    /** Seconds of one step. */
    readonly step: number;

    /** Pairs that met without a statement about them, with the numbers of their materials, once for each two materials that differ in them. */
    readonly assumed: readonly IAssumed[];

    /**
     * Loose parts whose own damping nobody stated. None was taken, so what slows them is
     * only what they meet and the fluid around them.
     */
    readonly undamped: readonly IPart[];
  }

  /** The greatest push on a led body. */
  export interface IPushed {
    /** Number of the body. */
    readonly body: number;

    /** Greatest common force of a sixtieth of a second, newtons. */
    readonly force: number;

    /** Greatest common moment about the place of one of these pushes, newton metres. */
    readonly moment: number;
  }

  /** What happened at one second. */
  export interface IEvent {
    /** Second. */
    readonly second: number;

    /** Number of the statement, or -1. */
    readonly statement: number;

    /** What happened. */
    readonly kind: "impact" | "parted";

    /** One side. Of a joint it is the link that came off. */
    readonly a: IPart;

    /**
     * The other side, which is `a` for a part that came apart and what carried the link for a joint, or `null`
     * for a tie among the laws, whose statement names it.
     */
    readonly b: IPart | null;

    /** Where, metres in the world. For such a tie it is the centre of mass of `a`. */
    readonly point: IAutoMovieVector3;

    /** Push on `b`, newton seconds. */
    readonly impulse: IAutoMovieVector3;

    /**
     * Unit normal of the touch in the world, from `a` to `b`, of several points their mean by what
     * they push. Without a surface it is the way in which `a` goes in. `null` for `parted`, and where
     * nothing tells a direction.
     */
    readonly normal: IAutoMovieVector3 | null;

    /** Speed with which both came together along the normal, metres per second. `null` for `parted`. */
    readonly speed: number | null;
  }

  /** A pair about which nobody stated anything. What its materials do not tell either is told in a finding. */
  export interface IAssumed {
    /** One side. */
    readonly a: IPart;

    /** The other side. */
    readonly b: IPart;

    /** Friction that was taken for a touch that holds. */
    readonly friction: number;

    /** Friction that was taken for a touch that slides. */
    readonly sliding: number;

    /** Restitution that was taken. */
    readonly restitution: number;
  }

  /** Seconds within which {@link simulate} takes two instants for one. */
  export const SAME_INSTANT: number = SAME;

  /** Two movements of the same things, by what happens in each. */
  export interface ICompared {
    /** What happens in one, in any order. */
    readonly before: readonly IInstant[];

    /** What happens in the other one. */
    readonly after: readonly IInstant[];
  }

  /** Something that happens at one instant. */
  export interface IInstant {
    /** What happens to whom, such as an impact between two parts. It may happen several times. */
    readonly name: string;

    /** Second. */
    readonly second: number;
  }

  /** Something that both movements do not do at the same instant. */
  export interface IDifference {
    /** What happens to whom. */
    readonly name: string;

    /** Which time it is that this happens, counted from 0. */
    readonly order: number;

    /** Second of the one movement, or `null` where it does not happen. */
    readonly before: number | null;

    /** Second of the other movement, or `null` where it does not happen. */
    readonly after: number | null;
  }

  /**
   * Tell what happens at different instants in two movements, such as the impacts or the bounces
   * that two versions of a solver find for the same request.
   *
   * The first instant of a name is held against the first one of that name in the other movement, the
   * second against the second, and so on. Two within {@link SAME_INSTANT} are one. An empty
   * list says that both movements do the same.
   */
  export function compare(props: ICompared): readonly IDifference[] {
    return compareInstants(props);
  }

  /**
   * Step everything that has its own mechanics through time.
   *
   * It is the one place of the engine that computes from one step to the next,
   * because such parts have no future that could be known beforehand. It is done
   * once at the compilation, and playback reads the stored states. What is led is
   * followed and never pushed back. What it receives stands in the answer, and a
   * caller may solve the led bodies again with it.
   *
   * What the author states about a pair counts before the materials. Things that
   * have come to rest are not computed on. The steps are counted from the begin, so
   * the same request gives the same bytes, and a request that goes on from the end
   * of another one gives what one long request would have given.
   *
   * Something is always played, and everything that is wrong with it stands in the findings.
   *
   * Cords, sheets, volumes, free bodies and loose joints move together. A part without any extent goes with the
   * root of its body. A free body without a state at the begin stands at the origin of the world, also when
   * everything else settles first, unless given in an {@link ISettledStart}.
   *
   * A joint, a loop or a hold that bears no more than a stated force or moment parts for good where it gets more. An
   * impact counts as lasting the time that `tolerance` admits. A link that comes off goes on with its place and its
   * speeds and carries what hangs on it.
   *
   * Where the strength of a drive is used up, the coordinate falls behind its played motion. That is `missed`, with
   * the seconds and the greatest lag.
   *
   * A begin whose places are not as far apart as firm lengths, holds and joints ask is brought to
   * the nearest places that are, without giving it any speed. Where a point moves by more than the
   * tolerance for that, the movement is given with a finding that names the part and the way.
   *
   * A cord parts where a known line goes through it, wherever an edge crosses it, and in the middle of
   * the piece that is drawn farther than it bears. Its stored states then have the points of the end
   * from the begin on, and the first of them states where these come from. Nothing parts while everything settles.
   *
   * An overlap at the begin that nobody ordered is a `conflict`. It stays and pushes nothing. A
   * mass, a friction or a restitution that nobody stated is assumed, and a warning names the
   * number. Steps can split at a crossing or repeat with a wider search. Independent free
   * motion carries its error from the start of each uninterrupted flight. Where the force
   * bounds leave that error undecided, the flight is returned with a warning. Where steps leave more than
   * the tolerance, where nothing comes to rest and where
   * `most` operations are used up, the best state so far is played as `undecided`. The cost grows
   * with the points and touches of what moves, and with the seconds.
   *
   * @param work Observe pair tests, integration and temporary storage for this call.
   *   Independent of the solver's operation limit. Omit for ordinary execution.
   */
  export function simulate(
    props: IProps,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieStagingResult<ISimulated, ISimulated> {
    return simulateLoose(props, work);
  }
}
