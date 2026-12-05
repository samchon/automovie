import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The identity frame a posture is planned in before it is carried.
 */
export const HUMAN_MOUNTED_FRAME_LOCAL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
