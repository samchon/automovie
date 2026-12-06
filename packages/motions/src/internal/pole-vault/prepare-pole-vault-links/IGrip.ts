import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Static grip location and its nearest upper material hinge.
 */
export interface IGrip {
  /**
   * Shaft point in the unbent model's axes.
   */
  rest: IAutoMovieRigidTransform;
  /**
   * The place of the owning link's moving upper hinge in the carrying links,
   * when the link turns.
   */
  owner?: number;
  /**
   * The grip frame within the hinge, in metres and quaternion axes.
   */
  at?: IAutoMovieRigidTransform;
}
