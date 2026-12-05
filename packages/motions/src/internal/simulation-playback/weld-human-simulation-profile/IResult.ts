import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

/**
 * A profile with its welds applied.
 */
export interface IResult {
  /**
   * The profile.
   */
  profile: IAutoMoviePhysicalProfile;

  /**
   * By its segment, then its collider, the index of the welded bone the
   * collider came from, -1 for the segment's own.
   */
  riders: readonly (readonly number[])[];
}
