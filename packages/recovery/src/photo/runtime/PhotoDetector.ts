import { openPhotoDetector } from "../../internal/photo-runtime/photo-detector/openPhotoDetector";
import { openPhotoWorker } from "../../internal/photo-runtime/photo-detector/openPhotoWorker";
import { PHOTO_MODEL_SET } from "../../internal/photo-runtime/photo-model/PHOTO_MODEL_SET";
import { photoRuntimeUrl } from "../../internal/photo-runtime/photo-model/photoRuntimeUrl";
import { findPhotoSegmenter } from "../../internal/photo-runtime/photo-segment/findPhotoSegmenter";
import { runPhotoSegmentWorker } from "../../internal/photo-runtime/photo-segment/runPhotoSegmentWorker";
import { selectPhotoHair } from "../../internal/photo-runtime/photo-segment/selectPhotoHair";
import type { IPhotoDetectorResult } from "./structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "./structures/IPhotoDetectorSession";
import type { IPhotoHairResult } from "./structures/IPhotoHairResult";
import type { IPhotoModelSet } from "./structures/IPhotoModelSet";
import type { IPhotoSegmentation } from "./structures/IPhotoSegmentation";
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

  /**
   * Give every pixel of a photo a class of one segmenter.
   *
   * The photo keeps its proportions whatever input the model has. Each call
   * loads the model into a worker of its own and releases it afterwards.
   *
   * @param id The segmenter's name in the set.
   * @param frame The photo, of any size.
   * @param models The directory the installer wrote, on the page's origin.
   * @param signal Aborting ends the worker.
   * @param set The set that describes the segmenter, by default the packaged one.
   * @param backend The backend to run. The CPU settles equal values the same way
   *   on every device.
   * @throws {Error} When the set has no such segmenter or the model fails.
   */
  export async function segment(
    id: string,
    frame: ImageData,
    models: string = "/models/photo",
    signal?: AbortSignal,
    set: IPhotoModelSet = PHOTO_MODEL_SET,
    backend: PhotoDetectorBackend = "cpu",
  ): Promise<IPhotoSegmentation> {
    return runPhotoSegmentWorker(
      frame,
      models,
      findPhotoSegmenter(set, id),
      backend,
      signal,
    );
  }

  /**
   * Find the hair of a photo of any size with the segmenter `hair`.
   *
   * A null reading means no opaque hair was found.
   *
   * @param frame The photo.
   * @param models The directory the installer wrote, on the page's origin.
   * @param signal Aborting ends the worker.
   * @param set A set whose segmenter `hair` has a class `hair`.
   */
  export async function hair(
    frame: ImageData,
    models: string = "/models/photo",
    signal?: AbortSignal,
    set: IPhotoModelSet = PHOTO_MODEL_SET,
  ): Promise<IPhotoHairResult> {
    return selectPhotoHair(await segment("hair", frame, models, signal, set));
  }
}
