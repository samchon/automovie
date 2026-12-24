import type {
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionRigidBody,
  IAutoMovieMotionRigidCloth,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A pinned cloth patch in contact with a rigid scene prop. */
export namespace AutoMovieMotionCloth {
  /** A cloth patch, pin positions and a capsule prop at their shared cue. */
  export interface ICapsuleExchange extends IAutoMovieMotionRigidCloth {
    /** A single fixed root link with one positive-mass capsule body. */
    readonly prop: NonNullable<IAutoMovieMotionRigidBody["model"]>;

    /** Initial world placement of the prop root. */
    readonly from: IAutoMovieRigidTransform;

    /** Initial world linear velocity of the prop's centre of mass, metres per second. */
    readonly velocity: IAutoMovieVector3;

    /** Initial world angular velocity, radians per second; none when absent. */
    readonly spin?: IAutoMovieVector3;
  }

  /** Let a capsule prop run into a pinned patch and push it, and be pushed. */
  export function capsuleExchange(
    props: ICapsuleExchange,
  ): IAutoMovieMotionMovementRigid {
    const { prop, from, velocity, spin, ...cloth } = props;
    return {
      type: "rigid",
      bodies: [
        {
          model: prop,
          shape: { type: "entity" },
          from,
          start: cloth.start,
          velocity,
          ...(spin === undefined ? {} : { spin }),
        },
      ],
      cloth,
    };
  }
}
