import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

/**
 * A collision exclusion of the solved profile.
 */
export type Exclusion = NonNullable<
  IAutoMoviePhysicalProfile["collisionExclusions"]
>[number];
