import { openPhotoDetector } from "../../internal/photo-runtime/photo-detector/openPhotoDetector";
import { openPhotoWorker } from "../../internal/photo-runtime/photo-detector/openPhotoWorker";
import { runPhotoHairWorker } from "../../internal/photo-runtime/photo-hair/runPhotoHairWorker";
import { PHOTO_MODEL_SET } from "../../internal/photo-runtime/photo-model/PHOTO_MODEL_SET";
import { photoRuntimeUrl } from "../../internal/photo-runtime/photo-model/photoRuntimeUrl";
import type { IPhotoDetectorResult } from "./structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "./structures/IPhotoDetectorSession";
import type { IPhotoHairResult } from "./structures/IPhotoHairResult";
import type { IPhotoModelSet } from "./structures/IPhotoModelSet";
import type { PhotoDetectorBackend } from "./structures/PhotoDetectorBackend";

/** On-device photo detection using models installed on the page's origin. */
export namespace PhotoDetector {
  /**
   * Load a set of detectors for one subject.
   *
   * @param models The directory the installer wrote, on the page's origin.
   * @param backend The backend to run.
   * @param signal Aborting closes the session.
   * @param set The detectors, by default BlazePose Full and Face Mesh.
   */
  export function open(
    models: string = "/models/photo",
    backend: PhotoDetectorBackend = "cpu",
    signal?: AbortSignal,
    set: IPhotoModelSet = PHOTO_MODEL_SET,
  ): Promise<IPhotoDetectorResult<IPhotoDetectorSession>> {
    return openPhotoDetector(
      (stop: AbortSignal) => {
        const url: URL = photoRuntimeUrl(models, "PhotoWorker.js");
        return openPhotoWorker(
          new Worker(url, { type: "module" }),
          {
            type: "open",
            models: new URL(".", url).href,
            backend,
            set,
          },
          stop,
        );
      },
      signal,
      backend,
    );
  }

  /** Segment a 512 by 512 still. A null reading means no opaque hair was found. */
  export function hair(
    frame: ImageData,
    models: string = "/models/photo",
    signal?: AbortSignal,
  ): Promise<IPhotoHairResult> {
    return runPhotoHairWorker(frame, models, signal);
  }
}
