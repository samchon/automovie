import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** The identity rigid transform: the world frame at its origin, unturned. */
export const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
