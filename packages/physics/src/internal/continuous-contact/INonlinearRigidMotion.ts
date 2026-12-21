import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/**
 * Rigid body motion with constant linear and angular velocity about a local
 * rotation center (`dimforge/parry@b3c3584ce9`, Apache-2.0).
 */
export interface INonlinearRigidMotion {
  /** World rigid frame of the shape at time `t` (seconds). */
  readonly positionAt: (t: number) => Frame;
  /** World linear velocity in m/s. */
  readonly linearVelocity: Vector;
  /** World angular velocity vector in rad/s. */
  readonly angularVelocity: Vector;
  /** Center of rotation in the shape's local frame (metres). */
  readonly localCenter: Vector;
}
