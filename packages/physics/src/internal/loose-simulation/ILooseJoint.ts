import type { IAutoMovieRigJointMotion } from "@automovie/interface";

import type { ILooseBreaks } from "./ILooseBreaks";

/** A loose joint: how a rigid body hangs on another one or on something led. */
export interface ILooseJoint {
  /** Number of the rigid body that it moves. */
  readonly child: number;

  /** Number of the rigid body that carries it, or -1. */
  readonly parent: number;

  /** Number of the known movement of the link inside that body, or -1 where it stands in it. */
  readonly shift: number;

  /** Number of the mover that carries it, or -1. */
  readonly mover: number;

  /** The frame of the joint in what carries it, as a frame that stands. */
  readonly frame: Float64Array;

  /** How the child moves in it. */
  readonly motion: IAutoMovieRigJointMotion;

  /** Number of its first coordinate among those that are moved here. */
  readonly first: number;

  /** Its coordinates. */
  readonly freedoms: readonly ILooseJoint.IFreedom[];

  /** Metres that turn an angle into a way, so that both can be weighed against each other. */
  readonly lever: number;

  /** What it bears before the child comes off, or `null`. */
  readonly breaks: ILooseBreaks | null;

  /**
   * The second from which on the child is off, with the values that the coordinates keep, radians and metres.
   * `null` while it holds.
   */
  readonly off: { readonly second: number; readonly values: readonly number[] } | null;
}
export namespace ILooseJoint {
  /** One coordinate in radians or metres. */
  export interface IFreedom {
    /** Its number among the coordinates of the rig. */
    readonly coordinate: number;

    /** Whether it is a turn. */
    readonly turns: boolean;

    /** Value at which its spring pulls nothing. */
    readonly rest: number;

    /** Newton metres for each radian, or newtons for each metre. */
    readonly stiffness: number;

    /** The same for each second. */
    readonly damping: number;

    /** Newton metres or newtons below which it does not start to move. */
    readonly friction: number;
  }
}
