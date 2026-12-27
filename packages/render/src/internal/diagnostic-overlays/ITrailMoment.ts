import type { ITrailPlace } from "./ITrailPlace";

/** What the trails read of the scene placed at one second. */
export interface ITrailMoment {
  /** The playback occurrence shown there. */
  readonly scope: number | null;

  /** Where each path stood that had an object. */
  readonly places: ReadonlyMap<string, ITrailPlace>;
}
