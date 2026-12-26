import type { ITrailMoment } from "./ITrailMoment";

/** The moments of the last sampling, for the samplings that follow it. */
export interface IKeptTrailMoments {
  /** The paths that they were read for, as text. */
  paths: string;

  /** The moments by their second. */
  readonly moments: Map<number, ITrailMoment>;
}
