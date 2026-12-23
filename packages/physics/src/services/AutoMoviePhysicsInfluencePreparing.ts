import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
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

  /** A frame that a link carries, or one that moves in the world by itself. */
  export type IFrame = IFrameOnLink | IFrameMoving;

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

    /** An acceleration that depends on the place. */
    export interface IField extends IBase {
      /** The variant. */
      readonly type: "field";

      /** Numbers of the bodies. */
      readonly on: readonly number[];

      /** Its frame. */
      readonly in: IFrame;

      /** Even part, metres per second squared, or `null`. */
      readonly even: IAutoMovieVector3 | null;

      /** Pull to the centre that falls with the squared distance. 0 for none. */
      readonly central: number;
    }

    /** A fluid around bodies. */
    export interface IFluid extends IBase, Pick<IAutoMovieStagingInfluenceFluid, "bounded" | "density" | "viscosity" | "flow" | "shear" | "gusts"> {
      /** The variant. */
      readonly type: "fluid";

      /** Numbers of the bodies. */
      readonly on: readonly number[];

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
   * The forces on one body as functions of its state.
   *
   * A state is thirteen numbers of the root in the world: place, attitude, speed in
   * metres per second and turning speed in radians per second.
   */
  export interface IReader {
    /** Seconds at which a force jumps, in rising order. */
    readonly jumps: readonly number[];

    /** Whether no force depends on place or speed, so that a flight is a formula. */
    readonly even: boolean;

    /** Write newtons and newton metres about the origin of the root. */
    readonly read: (second: number, state: Float64Array, out: Float64Array) => void;

    /**
     * Write the 6 by 6 mass of the fluid that has to move along with the root, row
     * by row. All 0 without a fluid. It belongs to the mass and not to the forces: a
     * body that is lighter than its fluid would not settle otherwise.
     */
    readonly carried: (second: number, state: Float64Array, out: Float64Array) => void;

    /** Write the six numbers of momentum that the links give this fluid. */
    readonly driven: (second: number, state: Float64Array, out: Float64Array) => void;
  }

  /**
   * Prepare all influences on one body whose movement is not known yet.
   *
   * The influences are added. Each acts in its own time, and what carries it moves
   * as stated. The lift of a fluid is that of the volume below its surface, and its
   * push follows from the speed of each face against the stream, so a stone and a
   * leaf fall differently by their shapes alone.
   *
   * It refuses an acceleration of an unknown mass and a fluid around a surface that
   * bounds no volume. The functions keep nothing between calls. Preparing costs a
   * walk over the faces, a reading costs one over the faces that are wetted.
   */
  export function prepare(props: IProps): IAutoMovieStagingResult<IReader> {
    // @todo Write each law as a force and a moment about the root, and the fluid
    // that moves along as a mass. Flights with drag and floating things need it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMoviePhysicsInfluencePreparing.prepare", props);
  }
}
