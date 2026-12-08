import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The grip at a second, or at a ratio of a path.
 */
export type Path = (t: number) => IAutoMovieRigidTransform;
