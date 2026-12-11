import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * A support's world frame at a film second.
 */
export type HumanMountOffSupportsRead = (film: number) => IAutoMovieRigidTransform;
