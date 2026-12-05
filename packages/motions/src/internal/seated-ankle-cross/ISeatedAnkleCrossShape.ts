import type {
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A leg collider's bone, world pose, metre bounds and stable reader slot.
 */
export interface ISeatedAnkleCrossShape {
  /**
   * The bone the collider rides.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * The collider's world pose.
   */
  pose: IAutoMovieRigidTransform;

  /**
   * The collider.
   */
  shape: IAutoMoviePhysicalShape;

  /**
   * Its world axis-aligned bounds, metres.
   */
  bounds: IAutoMoviePhysicalShapeBounds.IResult;

  /**
   * Its place among the shapes of its reader (`ISeatedAnkleCrossShapeReader.shapes`).
   */
  slot: number;
}
