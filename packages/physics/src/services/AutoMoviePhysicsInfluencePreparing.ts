import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigFlow,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingInfluenceFluid,
  IAutoMovieStagingResult,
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
     * Metres that count as met. A face that lies level comes into a fluid over this depth, so
     * that no force jumps where a step cannot see it.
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

  /** A frame that a link carries, one that moves in the world by itself, one that is told at each call, or one made of others. */
  export type IFrame = IFrameOnLink | IFrameMoving | IFrameTold | IFrameMade;

  /**
   * A frame that is the weighted mean of others. Its place is their mean and its attitude the one nearest to
   * theirs. What pushes it is shared by them so that it does the same work on all of them as on the frame.
   */
  export interface IFrameMade {
    /** The variant. */
    readonly type: "made";

    /** What it is made of. Only the ratios of the weights count, and at least one is positive. */
    readonly members: readonly IFrameMade.IMember[];

    /** The frame in that mean. */
    readonly at: IAutoMovieRigidTransform;

    /**
     * Takes a second at which the members are turned so far apart that no single rotation is nearest to
     * all, so that the one of the greatest weight counts. Absent, nobody is told.
     */
    readonly undecided?: (second: number) => void;
  }
  export namespace IFrameMade {
    /** One of the others. */
    export interface IMember {
      /** The frame. */
      readonly frame: IFrame;

      /** Its weight. */
      readonly weight: number;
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
       * Pull to the centre that falls with the squared distance. 0 for none. It pulls every part of
       * the volume of a link, also when the centre lies inside.
       */
      readonly central: number;
    }

    /** A fluid around bodies. */
    export interface IFluid
      extends
        IBase,
        IOn,
        Pick<IAutoMovieStagingInfluenceFluid, "bounded" | "density" | "viscosity" | "flow" | "shear" | "gusts"> {
      /** The variant. */
      readonly type: "fluid";

      /** Its surface is the XZ plane of this frame. */
      readonly surface: IFrame;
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

    /**
     * Write the 6 by 6 mass of the fluid that has to move along with the root, row
     * by row. All 0 without a fluid. It belongs to the mass and not to the forces: a
     * body that is lighter than its fluid would not settle otherwise.
     */
    readonly carried: Read;

    /** Write the six numbers of momentum that the links give this fluid. */
    readonly driven: Read;
  }

  /**
   * Prepare all influences on one body whose movement is not known yet.
   *
   * The influences are added. Each acts in its own time, and what carries it moves
   * as stated. The lift of a fluid is that of the volume below its surface, and its
   * push follows from the speed of each face against the stream, so a stone and a
   * leaf fall differently by their shapes alone.
   *
   * There are functions for every request, and findings tell beside them what differs
   * from it. A mass that nobody stated is assumed, and an open mesh displaces nothing.
   * Of two fluids at one place the first one stays, on every link that the other one
   * reaches. A statement that cannot be read is left out.
   *
   * The functions keep nothing between calls. Preparing costs a walk over the faces, a
   * reading costs one over the faces that are wetted.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieStagingResult<IReader, IReader> {
    return prepareInfluence(props);
  }
}
