import type { IAutoMovieCameraError } from "@automovie/interface";

/**
 * Camera finding sample whose base reason text may be built lazily so only the
 * witness retained by a grouped run formats its text.
 */
export interface IGroupableCameraError extends IAutoMovieCameraError {
  readonly buildReason?: () => string;
}
