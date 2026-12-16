import type { IPhotoDetectorResponse } from "./internal/photo-detector/IPhotoDetectorResponse";
import type { IPhotoDetectorWorker } from "./internal/photo-detector/IPhotoDetectorWorker";
import { openPhotoDetector } from "./internal/photo-detector/openPhotoDetector";
import type { IPhotoDetectorResult } from "./structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "./structures/IPhotoDetectorSession";
import type { PhotoDetectorBackend } from "./structures/PhotoDetectorBackend";

/**
 * The page's side of the photo detectors: BlazePose Full with segmentation
 * and Face Mesh, run by TensorFlow.js in a worker of their own.
 *
 * Every graph comes from the page's own origin and is checked against its
 * pinned length and SHA-256 before use, and the photo never leaves the
 * browser. The detectors locate detector sites and foreground only; a person
 * places or confirms every anatomical level and edge.
 */
export namespace PhotoDetector {
  /**
   * Start a worker for one subject and load its detectors.
   *
   * @param models The models root on the page's origin, holding each pinned
   *   graph under its Kaggle path after `mediapipe/`, such as
   *   `${SITE_BASE}/models/photo`.
   * @param backend The backend to run; `cpu` needs no graphics API.
   * @param signal Aborting it before the detectors load terminates the worker.
   * @returns The session, or why loading failed.
   * @throws {DOMException} An `AbortError` when `signal` aborts first.
   */
  export function open(
    models: string,
    backend: PhotoDetectorBackend,
    signal?: AbortSignal,
  ): Promise<IPhotoDetectorResult<IPhotoDetectorSession>> {
    return openPhotoDetector(
      {
        spawn(
          answer: (response: IPhotoDetectorResponse) => void,
          fail: () => void,
        ): IPhotoDetectorWorker {
          const worker: Worker = new Worker(
            new URL("./package/PhotoDetectorWorker.ts", import.meta.url),
          );
          worker.onmessage = (event: MessageEvent<IPhotoDetectorResponse>): void =>
            answer(event.data);
          worker.onerror = (event: ErrorEvent): void => {
            event.preventDefault();
            fail();
          };
          return worker;
        },
      },
      models,
      backend,
      signal,
    );
  }
}
