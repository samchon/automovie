import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** The identity transform used while a live target has no sampled values. */
export const NOWHERE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
