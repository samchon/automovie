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
       * centre of mass, and weaker where the centre lies inside.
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
  }

  /** A push of one second. */
  export interface IPush {
    /** Its second. */
    readonly second: number;

    /** Number of the statement. */
    readonly statement: number;

    /** Write newton seconds and newton metre seconds about the origin of the root. */
    readonly read: (state: Float64Array, out: Float64Array) => void;
  }

  /** The forces on one body as functions of its state. */
  export interface IReader {
    /** Seconds at which a force jumps, in rising order, with those of the pushes. */
    readonly jumps: readonly number[];

    /** Pushes of one second, in the order of the laws. They are in none of the forces below. */
    readonly pushes: readonly IPush[];

    /** Whether no force depends on place or speed, so that a flight is a formula. */
    readonly even: boolean;

    /** Where a law stops to hold. Whoever moves the body watches them. */
    readonly limits: readonly ILimit[];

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
