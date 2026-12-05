import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * An actual convex collider placed in the seat's material axes.
 */
export interface IPrepareMountSeatSolid {
  /**
   * The collider's parent frame in the seat's axes.
   */
  pose: IAutoMovieRigidTransform;

  /**
   * The independent shape in its parent's frame.
   */
  shape: IAutoMoviePhysicalShape;
}
