import type { IPhotoDetectorRequest } from "./IPhotoDetectorRequest";

/** The page's handle on one photo detector worker. */
export interface IPhotoDetectorWorker {
  /** Send a request; a `Blob` is shared, never copied. */
  postMessage(request: IPhotoDetectorRequest): void;

  /** Stop the worker at once, dropping any answer it has not sent. */
  terminate(): void;
}
