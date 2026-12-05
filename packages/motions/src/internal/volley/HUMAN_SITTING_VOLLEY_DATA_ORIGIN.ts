import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Ground and seated rest frame used to carry the low-body and recovered arm
 * goals.
 */
export const HUMAN_SITTING_VOLLEY_DATA_ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
