import type { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieFrameAimed,
  IAutoMovieMotionInterval,
  IAutoMovieRigFlow,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingInfluenceFluid,
  IAutoMovieStagingResult,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareInfluence } from "../internal/influence/prepareInfluence";

/** Turn stated forces into one function of the state of a free body. */
export namespace AutoMoviePhysicsInfluencePreparing {
  /** What is asked. */
  export interface IProps {
    /** The body. */
    readonly body: IBody;

    /** Everything that acts. What does not act on this body is left out. */
    readonly laws: readonly ILaw[];

    /** Acceleration of free fall. The lift of a fluid follows from it. */
    readonly gravity: IAutoMovieVector3;

    /** Seconds in which it is asked. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * Metres that count as met. A thin thing that lies level comes into a fluid over this depth,
     * so that no force jumps where a step cannot see it.
     *
     * @exclusiveMinimum 0
     */
    readonly tolerance: number;
  }

  /** A body as forces see it. */
  export interface IBody {
    /** Number of the body. */
    readonly body: number;

    /** Its links. */
    readonly links: readonly ILink[];
  }

  /** One link. */
  export interface ILink {
    /** Kilograms, or `null` when it is unknown. */
    readonly mass: number | null;

    /** Its centre of mass in its own frame, metres. */
    readonly centre: IAutoMovieVector3;

    /** Its solids in its own frame. */
    readonly solids: readonly IAutoMovieRigSolid[];

    /** What its rig states about a stream, or `null`. */
    readonly flow: IAutoMovieRigFlow | null;

    /** Its movement against the root, or `null` when it does not move there. */
    readonly moves: IMove | null;
  }

  /** Place and attitude over time, with knots at the same seconds. */
  export interface IMove {
    /** Metres. */
    readonly place: IAutoMovieStagedCurve;

    /** Attitude. */
    readonly attitude: IAutoMovieStagedCurve;
  }

  /**
   * A frame that a link carries, one on the points of a loose part, one that moves in the world by itself, one that is told
   * at each call, or one placed from others.
   */
  export type IFrame = IFrameOnLink | IFramePoints | IFrameMoving | IFrameTold | IFrameMade;

  /**
   * A frame that a rule places from others.
   *
   * A push on it acts at its origin, on each of them by its share. So the shares add
   * up to the push.
   */
  export interface IFrameMade {
    /** The variant. */
    readonly type: "made";

    /**
     * What it is placed from, in the order that its rule names. At least one has a
     * weight above 0.
     */
    readonly members: readonly IFrameMade.IMember[];

    /**
     * How it is placed. Absent, at the weighted mean of its members, with the
     * attitude nearest to theirs.
     */
    readonly rule?: IFrameMade.Rule;

    /** The frame against the one that the rule places. */
    readonly at: IAutoMovieRigidTransform;

    /**
     * Takes a second at which the rule names no single frame, and why. The rule
     * assumes one then. Absent, the findings of the request say that such seconds
     * pass unheard, unless the rule always names a frame.
     */
    readonly undecided?: (
      second: number,
      doubt: AutoMovieGeometryFrameRuleOperations.FrameDoubt,
    ) => void;
  }
  export namespace IFrameMade {
    /** One of the others. */
    export interface IMember {
      /** The frame. */
      readonly frame: IFrame;

      /**
       * Its weight. In a mean and among masses only the ratios count. Beside the other
       * rules it tells whether a push may reach this one: 0 only places the frame.
       *
       * @minimum 0
       */
      readonly weight: number;
    }

    /** A rule other than the mean. */
    export type Rule = IMass | IAimed | IProjected | ICarried | IAligned;

    /**
     * The common centre of masses, with world axes. Each member is the centre of one
     * mass, and its weight the kilograms.
     */
    export interface IMass {
      /** The variant. */
      readonly type: "mass";
    }

    /**
     * The first member, turned until an axis meets the origin of the second one. The
     * first one carries it whole.
     */
    export interface IAimed {
      /** The variant. */
      readonly type: "aimed";

      /** Unit direction in the axes of the frame. */
      readonly axis: IAutoMovieVector3;

      /** What stays upright, or `null` for the least turn. */
      readonly upright: IAutoMovieFrameAimed.IUpright | null;
    }

    /**
     * The first member, laid along a line onto the first solid that it meets. The link
     * of that solid carries it whole, or the first member where it meets none.
     */
    export interface IProjected {
      /** The variant. */
      readonly type: "projected";

      /** Unit direction in world axes. */
      readonly along: IAutoMovieVector3;

      /**
       * Metres by which the first member may lie in a solid and still stand on it.
       *
       * @minimum 0
       */
      readonly sunk: number;

      /**
       * The solids, one for each member behind the first, which is the frame of its
       * link. One that has no surface is left out.
       */
      readonly onto: readonly IAutoMovieRigSolid[];
    }

    /**
     * The first member (`frame`), carried rigidly as a carrier moves from the second
     * member (`from`) to the third (`to`): `to * inverse(from) * frame`. The third
     * member carries it whole.
     */
    export interface ICarried {
      /** The variant. */
      readonly type: "carried";
    }

    /**
     * The origin of the first member (`place`) with the attitude of the second member
     * (`attitude`). The first member carries it whole.
     */
    export interface IAligned {
      /** The variant. */
      readonly type: "aligned";
    }
  }

  /** A frame on a link of a body. */
  export interface IFrameOnLink {
    /** The variant. */
    readonly type: "link";

    /** Number of the body. */
    readonly body: number;

    /** Number of the link. */
    readonly link: number;

    /** The frame in the link. */
    readonly at: IAutoMovieRigidTransform;
  }

  /**
   * A weighted place on some points of a loose part. Only the loose simulation, which moves these points, can read it and
   * hand them a push, each by its weight.
   */
  export interface IFramePoints {
    /** The variant. */
    readonly type: "points";

    /** Number of the body. */
    readonly body: number;

    /** Number of the loose part. */
    readonly part: number;

    /** Numbers of the points. */
    readonly points: Uint32Array;

    /** Their weights, which sum to 1. */
    readonly weights: Float64Array;

    /**
     * The frame against that place, in the axes in which the part is stated at rest. It goes with the
     * matter around the points as a site on the part does. Absent, it is the place itself with these axes.
     *
     * The points of a cord do not tell its twist. A moment about its line twists it where a link holds two neighbouring
     * points of it and its shape shows the twist, and is borne by the root of its body else.
     */
    readonly at?: IAutoMovieRigidTransform;
  }

  /** A frame whose movement in the world is known. */
  export interface IFrameMoving {
    /** The variant. */
    readonly type: "moves";

    /** Its movement. */
    readonly move: IMove;
  }

  /**
   * A frame on something that is moved together with the body, so that nobody knows its movement beforehand.
   * Whoever moves both tells where it is in the state that is read.
   */
  export interface IFrameTold {
    /** The variant. */
    readonly type: "told";

    /**
     * Write eighteen numbers in world axes: 3 of the place in metres, 9 of the rotation row by row, 3 of the
     * speed in metres per second and 3 of the turning speed in radians per second.
     * Throws `RangeError` if the 3×3 rotation matrix is not right-handed orthonormal.
     */
    readonly read: (second: number, out: Float64Array) => void;
  }

  /** One influence with its time. */
  export type ILaw = ILaw.IForce | ILaw.IImpulse | ILaw.IField | ILaw.IFluid | ILaw.ITie;
  export namespace ILaw {
    /** What every law states. */
    export interface IBase {
      /** Number of the statement. */
      readonly statement: number;

      /** Seconds in which it acts. An impulse acts at the begin. */
      readonly during: IAutoMovieMotionInterval;

      /** Its size over time, or `null` for 1. */
      readonly size: IAutoMovieStagedCurve | null;
    }

    /** A force at a point. */
    export interface IForce extends IBase {
      /** The variant. */
      readonly type: "force";

      /** Where it acts. */
      readonly at: IFrame;

      /** In whose axes it is stated. */
      readonly in: IFrame;

      /** Newtons. */
      readonly force: IAutoMovieVector3;

      /** Newton metres beside it, or `null` for none. */
      readonly moment: IAutoMovieVector3 | null;
    }

    /** A push at one second. */
    export interface IImpulse extends IBase {
      /** The variant. */
      readonly type: "impulse";

      /** Where it acts. */
      readonly at: IFrame;

      /** In whose axes it is stated. */
      readonly in: IFrame;

      /** Newton seconds. */
      readonly impulse: IAutoMovieVector3;

      /** Newton metre seconds beside it, or `null` for none. */
      readonly moment: IAutoMovieVector3 | null;
    }

    /** What of a body a law reaches. */
    export interface IReached {
      /** Number of the body. */
      readonly body: number;

      /** Number of the link, or `null` for the whole body with its loose parts. */
      readonly link: number | null;

      /**
       * Numbers of its solids, or `null` for the whole link. A field pulls the whole mass of a
       * link of which it reaches a solid.
       */
      readonly solids: readonly number[] | null;
    }

    /** What a law that reaches whole bodies states. */
    export interface IOn {
      /** Numbers of the bodies. */
      readonly on: readonly number[];

      /**
       * What of these bodies it reaches. Absent, it reaches everything of them. A loose part
       * that is made of points is reached with its whole body alone.
       */
      readonly only?: readonly IReached[];
    }

    /** An acceleration that depends on the place. */
    export interface IField extends IBase, IOn {
      /** The variant. */
      readonly type: "field";

      /** Its frame. */
      readonly in: IFrame;

      /** Even part, metres per second squared, or `null`. */
      readonly even: IAutoMovieVector3 | null;

      /**
       * Pull to the centre that falls with the squared distance. 0 for none. It pulls each link at its
       * centre of mass, and weaker where the centre lies inside. It pulls the fluid that a link displaces in the same way.
       */
      readonly central: number;
    }

    /** A fluid around bodies. */
    export interface IFluid
      extends
        IBase,
        IOn,
        Pick<
          AutoMovieResolvedNumbers<IAutoMovieStagingInfluenceFluid>,
          "bounded" | "waves" | "density" | "viscosity" | "flow" | "shear" | "gusts"
        > {
      /** The variant. */
      readonly type: "fluid";

      /** Its surface is the XZ plane of this frame, or the `waves` that run over it. */
      readonly surface: IFrame;

      /** Selected water footprint in surface XZ and fixed bed elevation in world metres. */
      readonly volume?: {
        readonly outline?: readonly IAutoMovieVector2[];
        readonly holes?: readonly (readonly IAutoMovieVector2[])[];
        readonly bedY?: number;
      };

      /**
       * Optional time-varying surface level offset along the `+Y` axis of `surface`,
       * in metres (`#8829`). Absent or `null`, the surface stays at `0` in `surface`.
       */
      readonly level?: IAutoMovieStagedCurve | null;
    }

    /**
     * A cord without a mass between two frames. One that cannot be stretched is no
     * law but a hold.
     */
    export interface ITie extends IBase {
      /** The variant. */
      readonly type: "tie";

      /** One end. */
      readonly a: IFrame;

      /** Points over which it runs, in order. */
      readonly over: readonly IFrame[];

      /** The other end. */
      readonly b: IFrame;

      /** Its length without a pull over time, metres. */
      readonly length: IAutoMovieStagedCurve;

      /** Newtons for each unit of strain beyond it. */
      readonly stretch: number;

      /** Newtons for each unit of strain per second. */
      readonly damping: number;

      /** Newtons at which it parts, or `null`. */
      readonly breaks: number | null;
    }
  }

  /**
   * Write numbers for one second and one state of a body.
   *
   * A state is thirteen numbers of the root in the world: place, attitude, speed in
   * metres per second and turning speed in radians per second.
   */
  export type Read = (
    second: number,
    state: Float64Array,
    out: Float64Array,
  ) => void;

  /** Tell how far a state is beyond a bound: newtons or metres above 0, and not above 0 before. */
  export type Over = (second: number, state: Float64Array) => number;

  /** Give the functions as they are without one statement, such as a tie that parted. */
  export type Release = (statement: number) => IReader;

  /** A bound that the body may pass on its way. */
  export interface ILimit {
    /** Number of the statement. */
    readonly statement: number;

    /**
     * What it bounds. A tie `parts` at its bound and is released by whoever moves the body.
     * When the centre of a field is `inside` the bounds of a link whose solids bound no volume, the
     * pull is that on a point at its centre of mass, since nothing tells how its mass is spread.
     */
    readonly type: "parts" | "inside";

    /** How far a state is beyond it. */
    readonly over: Over;

    /**
     * Bounds `over` between two seconds. Absent where nothing tells how fast something that it reads goes,
     * such as a frame that is told at each call. Then only the seconds that are read are known.
     */
    readonly bound?: ILimitBound;
  }

  /** What proves that a body stays within a limit between two seconds. */
  export interface ILimitBound {
    /** Rising seconds at which something that the limit reads may change its law. */
    readonly knots: readonly number[];

    /** The greatest that `over` can be. */
    readonly most: Most;

    /** Signed bounds for a parting tie. Absent for limits without this proof. */
    readonly range?: LimitRange;
  }

  /**
   * Enclose `over` in newtons on the closed interval, including the right reading at a knot.
   *
   * The reference root starts at `state` and moves within `pace`. Each other root stays within
   * `apart` of it at the same second. Inactive seconds contribute minus infinity. Split at
   * `knots` to narrow the range. Infinite bounds give no proof in that direction.
   */
  export type LimitRange = (
    from: number,
    to: number,
    state: Float64Array,
    pace: IPace,
    apart: IApart,
  ) => readonly [least: number, greatest: number];

  /**
   * Tell the greatest that `over` can be from one second up to a later one, which itself does not count, with
   * none of the knots between them.
   *
   * It is rounded up, and comes down to `over` as the time gets shorter. Not above 0, no bound is passed. Above 0,
   * nothing is decided: a shorter time may be. Infinity where the time is too long to tell anything.
   *
   * @param state The state at the first second.
   * @param pace How fast the root goes from there on.
   */
  export type Most = (
    from: number,
    to: number,
    state: Float64Array,
    pace: IPace,
  ) => number;

  /**
   * How fast a root goes over a time, each number at least as great as at any second of it. The speeds of a
   * state are the rates of its place and attitude.
   */
  export interface IPace {
    /**
     * Speed of its origin, metres per second.
     *
     * @minimum 0
     */
    readonly speed: number;

    /**
     * Turning speed, radians per second.
     *
     * @minimum 0
     */
    readonly turning: number;

    /**
     * Size of the acceleration of its origin, metres per second squared. Infinity where none is known, which leaves
     * a longer time undecided.
     *
     * @minimum 0
     */
    readonly acceleration: number;

    /**
     * Size of the rate of its turning speed, radians per second squared. Infinity where none is known.
     *
     * @minimum 0
     */
    readonly twist: number;
  }

  /** What bounds how far the forces differ between two near states over a time. */
  export interface IVariationBound {
    /** Rising seconds at which something that a force reads may change its law. */
    readonly knots: readonly number[];

    /** Bound the difference between two of them. */
    readonly read: Vary;
  }

  /**
   * Bound how far the force and the moment differ between two states at the same second, whichever second of a time that is.
   *
   * The time goes from one second up to a later one, which itself does not count, with none of the knots between them. Both seconds
   * may be the same one. Then it bounds that second alone, and the pace is not asked for anything.
   *
   * One of both states goes on from the one that is given. The other one is at each second no farther away from it than is stated.
   *
   * It is rounded up and bounds the influences themselves. What `read` rounds comes beside it. As the time gets shorter it comes
   * down to the bound of its first second. It is 0 or next to it for equal states however long the time is, and falls in
   * proportion with the way between them but for these cases:
   *
   * - The axes of a frame that is aimed at another one, or the mean of several, may turn over at once. What is stated in them counts
   *   with twice its size.
   * - A tie that may be slack in one of both states and taut in the other may lose its whole pull.
   * - A solid that lies nearly level and comes into a fluid over about the tolerance may do so all at once.
   * - Two distinct wave readings allow for rounding of the phases and sums. Waves that move the water sideways also
   *   allow for the residual of the inverse that locates the water.
   * - An eighth of a solid whose middle may pass the outline of a `volume` or of one of its holes may lose or get all that the
   *   fluid does to it.
   * - After `release`, a fluid still takes its part of what a later one has. Where nothing tells where its surface goes, that may be
   *   any share of a solid, also for equal states.
   *
   * It is Infinity where nothing bounds the change: next to a centre that pulls a point, where a level face without a height breaks
   * a surface, and where the length of a tie may come down to 0. All of these count if they may come about within the time, so a
   * shorter one may have a bound.
   *
   * @param state The first of both states at the first second.
   * @param pace How fast the root goes from there on.
   * @param apart How far the other one is away at most, at any of these seconds.
   */
  export type Vary = (
    from: number,
    to: number,
    state: Float64Array,
    pace: IPace,
    apart: IApart,
  ) => IVariation;

  /** Greatest differences between two states of a root. */
  export interface IApart {
    /**
     * Metres between both origins.
     *
     * @minimum 0
     */
    readonly place: number;

    /**
     * Radians between both attitudes.
     *
     * @minimum 0
     */
    readonly turn: number;

    /**
     * Difference of the speeds of both origins, metres per second.
     *
     * @minimum 0
     */
    readonly speed: number;

    /**
     * Difference of the turning speeds, radians per second.
     *
     * @minimum 0
     */
    readonly turning: number;
  }

  /** Greatest sizes of a force and of a moment. */
  export interface IWrenchSize {
    /** Newtons. */
    readonly force: number;

    /** Newton metres about the origin that the root has in each state. */
    readonly moment: number;
  }

  /** How far what acts on a body differs between two states. */
  export interface IVariation extends IWrenchSize {
    /**
     * What is left of the difference after a loss is taken off, which can only bring both states together.
     *
     * At each second the difference is the sum of two parts. One is a force `L` and a moment `N` with `L · Δv + N · Δω <= 0`, where
     * `Δv` and `Δω` are the speeds of the other state less those of this one at that second. The other part is no greater than these
     * numbers. So a stiff drag, the damping of a tie and the settling on a surface count here by what the place changes in them, and
     * not by the speeds.
     */
    readonly driving: IWrenchSize;
  }

  /** What bounds the change of the forces along a movement. */
  export interface IChangeBound {
    /** Rising seconds at which something that a force reads may change its law. */
    readonly knots: readonly number[];

    /** Bound the change between two of them. */
    readonly read: Follow;
  }

  /**
   * Bound how fast the force and the moment change while the root goes from one state to a later one.
   *
   * No knot lies between both seconds. The later one is before the next knot, and is its lower neighbour in binary64 at the latest.
   *
   * @param begin The state at the first second.
   * @param end The state at the later one.
   * @param way How fast the root goes in between.
   */
  export type Follow = (
    from: number,
    to: number,
    begin: Float64Array,
    end: Float64Array,
    way: IWay,
  ) => IWrenchChange;

  /**
   * Greatest size of each Taylor coefficient of the movement of a root at any second of a time, from the first order on. An order
   * that is left out counts as unknown, and so do all rates that follow from it.
   */
  export interface IWay {
    /** Of its origin: its speed in metres per second, half of its acceleration, and so on. */
    readonly place: readonly number[];

    /**
     * Of its rotation, by how much longer each of them can make a unit vector: its turning speed `w` in radians per second, then at
     * most `(w² + t) / 2` with the size `t` of the rate of its turning speed, and so on.
     */
    readonly turn: readonly number[];
  }

  /** How fast a force and a moment change over a time. */
  export interface IWrenchChange {
    /** Of the force, newtons. */
    readonly force: IChange;

    /** Of the moment about the origin of the root, newton metres. */
    readonly moment: IChange;
  }

  /**
   * How fast a vector changes over a time. It is the sum of a smooth part and of a rest.
   *
   * With the second order `b` of `terms` and the length `s` of the time, it leaves the line between its two ends by at most
   * `b s² / 4 + 2 rest`.
   */
  export interface IChange {
    /**
     * Greatest size of each Taylor coefficient of the smooth part at any second of the time: of itself, of its rate, of half of its
     * second rate, and so on. Infinity where nothing tells it.
     */
    readonly terms: readonly number[];

    /** Greatest size of the rest, which is above 0 where something may bend, as at the slack of a tie. */
    readonly rest: number;
  }

  /** A push of one second. */
  export interface IPush {
    /** Its second. */
    readonly second: number;

    /** Number of the statement. */
    readonly statement: number;

    /** Write newton seconds and newton metre seconds about the origin of the root. */
    readonly read: (state: Float64Array, out: Float64Array) => void;

    /**
     * Bounds how far what `read` writes differs between a state and every other one that is no farther away, in newton seconds and
     * newton metre seconds about the origin that the root has in each state. The speeds do not count.
     *
     * It is 0 for equal states and falls in proportion with the way between them. Only axes that may turn over at once, as in `Vary`,
     * count with twice the size of the push however near both states are. Absent where nothing tells how far the place or the axes of
     * the push go.
     */
    readonly varies?: (state: Float64Array, apart: IApart) => IWrenchSize;

    /** Bound allowing opposite directions when only the lever and size are known. */
    readonly enclosure?: (state: Float64Array, apart: IApart) => IWrenchSize;
  }

  /** The forces on one body as functions of its state. */
  export interface IReader {
    /** Seconds at which a force jumps, in rising order, with those of the pushes. */
    readonly jumps: readonly number[];

    /** Pushes of one second, in the order of the laws. They are in none of the forces below. */
    readonly pushes: readonly IPush[];

    /** Whether no force depends on place or speed, so that a flight is a formula. */
    readonly even: boolean;

    /**
     * No pushes. Throughout the interval, after removing buoyancy, each force
     * component opposes the corresponding root speed or vanishes at rest.
     */
    readonly dissipative?: true;

    /**
     * Upper bound in newtons on the force opposing the supplied gravity for
     * dissipative motion. Absent means zero when dissipative. Compare with
     * the flying body's weight before assuming gravity cannot reverse.
     */
    readonly buoyancy?: number;

    /** Acceleration used to compute nonzero buoyancy, in world metres per second squared. */
    readonly buoyancyGravity?: IAutoMovieVector3;

    /** A second from which no continuous force acts. Pushes are listed separately. */
    readonly freeFrom?: number;

    /** After this second, remaining forces are even between scheduled jumps. */
    readonly evenFrom?: number;

    /** Where a law stops to hold. Whoever moves the body watches them, also between the seconds that it reads. */
    readonly limits: readonly ILimit[];

    /**
     * Bounds the size of the force that `read` writes, newtons, without its moment. Absent where nothing bounds one of the
     * influences, as with a fluid.
     *
     * It is the sum of the sizes of all forces, so it stays above the size of their sum where they work against each
     * other, however short the time is. A frame that is told does not hinder it, but for a tie or a centre that pulls a
     * link without a volume.
     */
    readonly size?: ILimitBound;

    /**
     * Bounds how far what `read` writes differs between two states at the same second of a time. A frame told at each call,
     * a projection that may jump between solids or waves with no slope bound can leave a law without a bound. If such laws
     * cover the request this member is absent. Otherwise their active intervals return Infinity, including the driving part.
     */
    readonly varies?: IVariationBound;

    /**
     * Bounds how fast what `read` writes changes along a movement that is known. The same availability rule applies as for
     * `varies`, including axes that may turn over at once among the laws without a rate. An active law without a rate gives
     * Infinity for the coefficients and rest of both vectors. Where a solid comes into a fluid, its share bends and may jump over
     * about the tolerance. That is in the `rest`.
     */
    readonly changes?: IChangeBound;

    /**
     * Alternative bounds when a direction or field origin can jump but the load
     * and its lever are bounded. The full load then counts in the remainder.
     * The same knots apply. Neither a derivative nor continuity of those axes is assumed.
     */
    readonly enclosure?: {
      readonly changes: IChangeBound;
      readonly varies: IVariationBound;
    };

    /** The functions without one statement. */
    readonly release: Release;

    /** Write newtons and newton metres about the origin of the root. */
    readonly read: Read;
  }

  /**
   * Prepare all influences on one body whose movement is not known yet.
   *
   * The influences are added. Each acts in its own time, and what carries it moves
   * as stated. A fluid bears each solid at eight points by what lies below its surface
   * there, and settles it on that surface. It pushes the solid at its middle by the
   * speed against the stream, the area that it shows and one stated number.
   *
   * Below a plane surface the eight points miss the displaced volume by at most a twelfth of the solid, and its middle, times
   * that volume, by a sixth of each half extent times the whole volume. That is against its volume spread evenly over its
   * extents. Waves add to that by their curvature, so those about as short as the solid may miss all of it.
   *
   * There are functions for every request, and findings tell beside them what differs
   * from it. A mass, a drag or a settling that nobody stated is assumed, and an open mesh displaces nothing.
   * Of two fluids at one place the first one is there, and one that ends at a surface
   * comes before one that fills all space. A statement that cannot be read is left out.
   *
   * A reader with limits reuses the last link frames only for the same second and
   * root coordinates. Preparing walks the faces. A reading takes eight points for
   * each solid in a fluid with a surface.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieStagingResult<IReader, IReader> {
    return prepareInfluence(props);
  }
}
