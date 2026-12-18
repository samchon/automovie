import type {
  IAutoMovieEntity,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionRigidCloth,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A pinned cloth patch in contact with a rigid scene prop. */
export namespace AutoMovieMotionCloth {
  /** A cloth patch, pin positions and a capsule prop at their shared cue. */
  export interface ICapsuleExchange<Link extends string> extends IAutoMovieMotionRigidCloth {
    /** A single fixed root link with one positive-mass capsule body. */
    readonly prop: IAutoMovieEntity<Link>;

    /** Initial world placement of the prop root. */
    readonly from: IAutoMovieRigidTransform;

    /** Initial world linear velocity of the prop's centre of mass, metres per second. */
    readonly velocity: IAutoMovieVector3;

    /** Initial world angular velocity, radians per second; none when absent. */
    readonly spin?: IAutoMovieVector3;
  }

  /** Let a capsule prop run into a pinned patch and push it, and be pushed. */
  export function capsuleExchange<Link extends string>(
    props: ICapsuleExchange<Link>,
  ): IAutoMovieMotionMovementRigid {
    const { prop, from, velocity, spin, ...cloth } = props;
    return {
      type: "rigid",
      bodies: [
        {
          entity: prop,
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
