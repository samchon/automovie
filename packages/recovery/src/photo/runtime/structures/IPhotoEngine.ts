import type { IPhotoDetectorResult } from "./IPhotoDetectorResult";
import type { IPhotoEngineRequest } from "./IPhotoEngineRequest";
import type { IPhotoEngineSession } from "./IPhotoEngineSession";

/** A program that runs one kind of model inside the detector's worker. */
export interface IPhotoEngine {
  /**
   * Build a detector from verified files.
   *
   * Report a backend that cannot start with the reason `backend`: the session
   * then tries the host's next one.
   *
   * @param request The files, options and backend.
   * @param signal Cancels the start.
   * @returns The open detector, or why it could not open.
   */
  open(
    request: IPhotoEngineRequest,
    signal: AbortSignal,
  ): Promise<IPhotoDetectorResult<IPhotoEngineSession>>;
}
