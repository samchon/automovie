import type { IJointArc } from "./IJointArc";
import type { ILooseJoint } from "./ILooseJoint";

/** A scalar solution for one frame on a prescribed support. */
export interface IJointSwing {
  readonly joint: ILooseJoint;
  readonly arcs: readonly IJointArc[];
  /** Acceleration of the coordinate at the last second, for the support reaction. */
  readonly acceleration: number;
  /** Travel of any carried point, including the allowed departure from the curve. */
  readonly travel: number;
  /** Error of the gravity approximation, in the energy norm of the linearized law. */
  readonly error: IJointSwing.IError | null;
}
export namespace IJointSwing {
  export interface IError {
    /** Lower bound on the natural frequency in radians per second. */
    readonly frequency: number;
    /** Upper bound on the norm of (frequency times angle error, speed error). */
    readonly speed: number;
  }
}
