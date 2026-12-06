import type { IAutoMovieTransform } from "@automovie/interface";

import { POSE_UNIT_SCALE } from "./POSE_UNIT_SCALE";

/** The root a pose without one is applied at. */
export const POSE_IDENTITY_ROOT: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: POSE_UNIT_SCALE,
};
