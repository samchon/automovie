import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The world frame, a shape's parent placed at the origin unturned.
 */
export const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
