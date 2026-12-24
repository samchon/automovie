import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";

/** A site of a partner or a prop, or of the performer's own body without an entity. */
export function place(
  site: string,
  entity?: string,
): IAutoMovieMotionFrameTargetSite {
  return { type: "site", site, ...(entity === undefined ? {} : { entity }) };
}
