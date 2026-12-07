import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A frame's left axis, +X: a body faces +Z with +Y up, as VRM 1.0 places the
 * humanoid, so its left hand lies toward +X.
 */
export const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
