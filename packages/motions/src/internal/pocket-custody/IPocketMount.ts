import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A site's mount: the bone its region rides and the prop's frame in that
 * bone's posed frame, metres.
 */
export interface IPocketMount {
  /**
   * The bone the region rides.
   */
  bone: IAutoMovieHumanoidSurfaces.IFrame["bone"];

  /**
   * The prop's frame in the bone's frame: at the region's point, unrotated.
   */
  offset: IAutoMovieRigidTransform;
}
