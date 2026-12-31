import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAimFrame,
  IAutoMovieStagingResult,
  IAutoMovieStagingVelocity,
  IAutoMovieTolerance,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { flyBody } from "../internal/free-flight/flyBody";
import type { AutoMoviePhysicsImpact } from "./AutoMoviePhysicsImpact";
import type { AutoMoviePhysicsInfluencePreparing } from "./AutoMoviePhysicsInfluencePreparing";

/** Move one free body between two touches. */
export namespace AutoMoviePhysicsFlight {
  /** What is asked. */
  export interface IProps {
    /** The body. */
    readonly body: IBody;

    /** Acceleration of free fall, metres per second squared. */
    readonly gravity: IAutoMovieVector3;

    /** Errors that count as met. */
    readonly tolerance: IAutoMovieTolerance;

    /** Seconds. The flight ends at the latest at the end. */
    readonly interval: IAutoMovieMotionInterval;

    /** How it leaves. */
    readonly start: IState;

    /** What is stated of the flight. Together they fix what is open in `start`. */
    readonly wishes: readonly IWish[];

    /** Forces beside weight, or `null` for none. */
    readonly outside: AutoMoviePhysicsInfluencePreparing.IReader | null;

    /** What it may meet. */
    readonly solids: readonly ISolid[];
  }

  /** What of a body decides how it flies. */
  export interface IBody {
    /** Number of the body. */
    readonly body: number;

    /** Kilograms, or `null` when it is unknown. Weight alone needs none. Else one is assumed and told. */
    readonly mass: number | null;

    /**
     * Its mass seen from the root over the flight, in order of time. One entry is a
     * body that keeps its shape.
     *
     * @minItems 1
     */
    readonly shape: readonly IShape[];

    /** Its solids in the frame of the root. */
    readonly solids: readonly IAutoMovieRigSolid[];
  }

  /** The mass of a body in the frame of its root at one second. */
  export interface IShape {
    /** Second. */
    readonly second: number;

    /** Centre of mass, metres. */
    readonly centre: IAutoMovieVector3;

    /** xx, yy, zz, yz, zx, xy of the inertia about it, kg m squared. */
    readonly inertia: Float64Array;

    /**
     * Angular momentum about it that the parts have against the root, kg m squared
     * per second.
     */
    readonly inner: IAutoMovieVector3;
  }

  /** Place and speed of the root at the begin. `null` is open and is found. */
  export interface IState {
    /** Metres in the world. */
    readonly place: IAutoMovieVector3;

    /** Attitude in the world. */
    readonly attitude: IAutoMovieQuaternion;

    /** Metres per second. */
    readonly velocity: IAutoMovieVector3 | null;

    /** Degrees per second. */
    readonly turning: IAutoMovieVector3 | null;
  }

  /** Something stated of the flight. */
  export type IWish = IWishPlace | IWishAttitude | IWishSpeed | IWishDirection | IWishHeight | IWishTouch;

  /** The root is at a place. */
  export interface IWishPlace {
    /** The variant. */
    readonly type: "place";

    /** Number of the statement. */
    readonly statement: number;

    /** Second, or `null` for the first one at which it gets there. */
    readonly second: number | null;

    /** The place over time, metres in the world. It may move. */
    readonly at: IAutoMovieStagedCurve;
  }

  /** The root has an attitude. */
  export interface IWishAttitude {
    /** The variant. */
    readonly type: "attitude";

    /** Number of the statement. */
    readonly statement: number;

    /** Second. */
    readonly second: number;

    /** The attitude over time in the world. */
    readonly at: IAutoMovieStagedCurve;

    /** Whole turns before it, or `null` for the shortest turn. */
    readonly turns: IAutoMovieStagingAimFrame.ITurns | null;
  }

  /** It leaves with a speed between two numbers. */
  export interface IWishSpeed {
    /** The variant. */
    readonly type: "speed";

    /** Number of the statement. */
    readonly statement: number;

    /** Least speed, metres per second. */
    readonly least: number;

    /** Greatest speed. */
    readonly most: number;
  }

  /** It leaves in a direction. */
  export interface IWishDirection {
    /** The variant. */
    readonly type: "direction";

    /** Number of the statement. */
    readonly statement: number;

    /** Unit direction in the world. */
    readonly direction: IAutoMovieVector3;
  }

  /** Its highest place lies so far above the begin. */
  export interface IWishHeight {
    /** The variant. */
    readonly type: "height";

    /** Number of the statement. */
    readonly statement: number;

    /**
     * Metres against the weight.
     *
     * @minimum 0
     */
    readonly above: number;
  }

  /**
   * It meets a solid on the way before it gets to its last place.
   *
   * A ball that bounces off something that keeps its movement is sent so that it gets there. The flight
   * of any other body ends at the touch, and it is sent there as such a ball would be. To what it
   * sticks it is sent when the touch is stated before the place.
   */
  export interface IWishTouch {
    /** The variant. */
    readonly type: "touch";

    /** Number of the statement. */
    readonly statement: number;

    /** Number of the solid. */
    readonly solid: number;
  }

  /** Something that it may meet, with its movement. */
  export interface ISolid {
    /** Number of the body, or -1 when it is none of the staging. */
    readonly body: number;

    /** Number of the link. */
    readonly link: number;

    /** The solid in the frame of the link. */
    readonly solid: IAutoMovieRigSolid;

    /** Place of the link over time in the world. */
    readonly place: IAutoMovieStagedCurve;

    /** Attitude of the link over time in the world. */
    readonly attitude: IAutoMovieStagedCurve;

    /**
     * Whether nothing here can change its movement. The body then bounces, slides or
     * rolls on it and flies on. Otherwise the flight stops at the touch, because the
     * other side answers too.
     */
    readonly keeps: boolean;

    /**
     * What the touch does. `sticks` ends every movement against it at the first touch,
     * and `null` lets both go through each other.
     */
    readonly response: AutoMoviePhysicsImpact.IResponse | "sticks" | null;

    /**
     * Force against the motion through the other while both overlap, newtons, or
     * `null` for none. It counts only for a solid without a response.
     *
     * @minimum 0
     */
    readonly resists: number | null;

    /**
     * Metres by which its push lies ahead of a rolling touch.
     *
     * @minimum 0
     */
    readonly rolling: number;
  }

  /** The movement that was found. */
  export interface IFlight {
    /** The root over the flight, in the world. */
    readonly pieces: IAutoMovieResolvedPieces;

    /** What it does in each part of the time, without a gap. */
    readonly stretches: readonly IStretch[];

    /** Its impacts in order of time. */
    readonly touches: readonly ITouched[];

    /** Where it came out of the solids that slow it, in order of time. */
    readonly exits: readonly IExit[];

    /** Ties that were pulled too hard on the way and let go, in order of time. */
    readonly parted: readonly IParted[];

    /** With what it left. */
    readonly start: Required<IAutoMovieStagingVelocity>;

    /**
     * What nobody stated of the begin and was therefore chosen here. `speed` is the
     * slowest one that does what is stated, or none at all. `time` is the earliest of
     * several separate times at which a flight does it. `turning` is a begin without any.
     */
    readonly chosen: readonly ("speed" | "time" | "turning")[];

    /**
     * The touch at which the other side answers too, or `null` when it was flown to
     * the end.
     */
    readonly stopped: ITouched | null;
  }

  /** A part of the time in which one law holds. */
  export interface IStretch {
    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /** What it does. */
    readonly kind: "flies" | "slides" | "rolls" | "spins" | "rests";

    /** Number of the solid that bears or holds it, or `null` in the air. */
    readonly solid: number | null;
  }

  /** The end of an overlap with a solid that slows the body. */
  export interface IExit {
    /** Second. */
    readonly second: number;

    /** Number of the solid. */
    readonly solid: number;
  }

  /** The end of a tie that was pulled too hard. */
  export interface IParted {
    /** Second. */
    readonly second: number;

    /** Number of its statement. */
    readonly statement: number;
  }

  /** A touch with one of the solids. */
  export interface ITouched {
    /** Second. */
    readonly second: number;

    /** Number of the solid. */
    readonly solid: number;

    /** Where, metres in the world. */
    readonly point: IAutoMovieVector3;

    /** Unit direction from the solid to the body. */
    readonly normal: IAutoMovieVector3;

    /** Push on the body, newton seconds, or `null` when it was not resolved here. */
    readonly impulse: IAutoMovieVector3 | null;
  }

  /**
   * Give the movement of a body that only weight and stated forces move.
   *
   * What the author wants of the flight decides its begin: a place at a second
   * gives the speed, a height gives the time, turns give the spin. Both may stand
   * still or move, because a place is given over time. Wishes that together leave
   * something open take the slowest begin.
   *
   * Every request has a flight. Of wishes that contradict each other the first in the
   * text counts. Each one that the flight does not do is told with the number that would
   * do, and the answer is no success then. Each number that nobody stated and that was
   * assumed for it is a warning.
   *
   * Under its weight alone the body runs a parabola, and it turns evenly from its attitude at the begin to
   * the wanted one, by the stated whole turns. So one that draws itself in turns no faster. Forces that
   * depend on place, speed or time are followed from picture to picture, and what they carry the end off is
   * added to the aim, for at most sixteen flights. What is missed then is told. Where these steps are estimated to
   * miss by more than a tenth of the error, the free flight is found once more in shorter ones, and what may then still
   * be off by more than the whole error is told.
   *
   * It looks for a touch in steps as long as the gap allows. A ball bounces with the stated share of its speed, and slides,
   * rolls and comes to rest on whatever bears it, also on an edge, a round ground or a floor that moves. Where the length of
   * a step on a surface or through a solid changes the way, the body is followed again in half of the steps, and in still
   * shorter ones when both ways lie too far apart. What may then be off by more than the whole error is told. Steps are not
   * shortened without end. A shortest one that a force still changes too much, or that is not proved to meet no ridge and no slot
   * of the triangles below a ball, is taken and told as an error.
   *
   * Two lengths of the steps that agree do not prove the flight. Where a bound of the forces does not prove it either, one warning
   * tells that the flight is an estimate. The bound can continue through separate tie releases and impacts, through solids that
   * slow a ball and along a flat face with a known translation. On a convex feature it can bound a slide without friction or an
   * established roll while the load and grip suffice. A possible grazing touch, overlapping changes of law or a loss of support
   * can leave the flight undecided.
   *
   * The same request gives the same flight to the last bit. The cost grows with the touches, and with the pictures
   * in which such a force acts or a ball lies on something.
   *
   * @param work Observe fresh integration steps, gap queries, solver attempts and temporary buffers
   *   for this call. The caller observes dispatches to outside laws separately.
   */
  export function fly(
    props: IProps,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieStagingResult<IFlight, IFlight> {
    return flyBody(props, work);
  }
}
