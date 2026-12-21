import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { INonlinearRigidMotion } from "./INonlinearRigidMotion";
import type { NonlinearShapeCastMode } from "./NonlinearShapeCastMode";

/**
 * Inputs to rotational nonlinear shape casting between two convex support-map
 * shapes (`dimforge/parry@b3c3584ce9`, Apache-2.0).
 */
export interface ICastShapesNonlinearProps {
  /** Rigid motion of shape 1 over `[startTime, endTime]`. */
  readonly motion1: INonlinearRigidMotion;
  /** Local bounding-sphere radius of shape 1 (metres). */
  readonly radius1: number;
  /** Support point of shape 1 in its local frame toward local direction `dir`. */
  readonly support1: (localDir: Vector) => Vector;
  /** Rigid motion of shape 2 over `[startTime, endTime]`. */
  readonly motion2: INonlinearRigidMotion;
  /** Local bounding-sphere radius of shape 2 (metres). */
  readonly radius2: number;
  /** Support point of shape 2 in its local frame toward local direction `dir`. */
  readonly support2: (localDir: Vector) => Vector;
  /**
   * Closest-points / signed-contact query in shape 1's local frame given
   * `pos12 = inv(pos1) * pos2`. Returns `intersecting: true` when overlapping,
   * or `point1` (shape 1 local), `point2` (shape 2 local), `normal1` (unit
   * normal from shape 1 toward shape 2 in shape 1 local), and signed `distance`
   * (`<= 0` when penetrating).
   */
  readonly queryContact: (pos12: Frame) => {
    readonly intersecting: boolean;
    readonly distance: number;
    readonly point1: Vector;
    readonly point2: Vector;
    readonly normal1: Vector;
  };
  /** Start time of the cast window (seconds). */
  readonly startTime: number;
  /** End time of the cast window (seconds). */
  readonly endTime: number;
  /** Penetration handling mode (default `{ type: "stopAtPenetration" }`). */
  readonly mode?: NonlinearShapeCastMode;
  /** Maximum conservative-advancement outer iterations (default `64`). */
  readonly maxIterations?: number;
  /** Convergence tolerance in seconds / metres (default `1e-6`). */
  readonly tolerance?: number;
}
