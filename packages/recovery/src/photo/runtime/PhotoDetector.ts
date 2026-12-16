import type { IPhotoDetectorResponse } from "../../internal/photo-runtime/photo-detector/IPhotoDetectorResponse";
import type { IPhotoDetectorWorker } from "../../internal/photo-runtime/photo-detector/IPhotoDetectorWorker";
import { openPhotoDetector } from "../../internal/photo-runtime/photo-detector/openPhotoDetector";
import { photoModelRoot } from "../../internal/photo-runtime/photo-model/photoModelRoot";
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
   *   `/models/photo`.
   * @param backend The backend to run; `cpu` needs no graphics API.
   * @param signal Aborting it before the detectors load terminates the worker.
   * @param spawn An optional factory for a host-provided worker.
   * @returns The session, or why loading failed.
   * @throws {DOMException} An `AbortError` when `signal` aborts first.
   */
  export function open(
    models: string = "/models/photo",
    backend: PhotoDetectorBackend = "cpu",
    signal?: AbortSignal,
    spawn?: () => Worker,
  ): Promise<IPhotoDetectorResult<IPhotoDetectorSession>> {
    const root: string = photoModelRoot(models);
    return openPhotoDetector(
      {
        spawn(
          answer: (response: IPhotoDetectorResponse) => void,
          fail: () => void,
        ): IPhotoDetectorWorker {
          const worker: Worker = spawn ? spawn() : new Worker(
            root + "/PhotoDetectorWorker.js",
          );
          worker.onmessage = (event: MessageEvent<IPhotoDetectorResponse>): void =>
            answer(event.data);
          worker.onerror = (event: ErrorEvent): void => {
            event.preventDefault();
            fail();
          };
          worker.onmessageerror = fail;
          return worker;
        },
      },
      root,
      backend,
      signal,
    );
  }
}
