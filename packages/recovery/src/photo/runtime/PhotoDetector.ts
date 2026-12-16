import { openPhotoDetector } from "../../internal/photo-runtime/photo-detector/openPhotoDetector";
import { openPhotoWorker } from "../../internal/photo-runtime/photo-detector/openPhotoWorker";
import { photoRuntimeUrl } from "../../internal/photo-runtime/photo-model/photoRuntimeUrl";
import type { IPhotoDetectorResult } from "./structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "./structures/IPhotoDetectorSession";
import type { IPhotoHairResult } from "./structures/IPhotoHairResult";
import type { PhotoDetectorBackend } from "./structures/PhotoDetectorBackend";

/** On-device photo detection using models installed on the page's origin. */
export namespace PhotoDetector {
  /** Load BlazePose Full and Face Mesh for one subject. */
  export function open(
    models: string = "/models/photo",
    backend: PhotoDetectorBackend = "cpu",
    signal?: AbortSignal,
  ): Promise<IPhotoDetectorResult<IPhotoDetectorSession>> {
    return openPhotoDetector((stop: AbortSignal) => {
      const url: URL = photoRuntimeUrl(models, "PhotoWorker.js");
      return openPhotoWorker(new Worker(url, { type: "module" }), {
        type: "open", models: new URL(".", url).href, backend,
      }, stop);
    }, signal, backend);
  }

  /** Segment a 512 by 512 still. A null reading means no opaque hair was found. */
  export async function hair(
    frame: ImageData,
    models: string = "/models/photo",
    signal?: AbortSignal,
  ): Promise<IPhotoHairResult> {
    signal?.throwIfAborted();
    if (frame.width !== 512 || frame.height !== 512) throw new Error("Invalid hair input");
    const url: URL = photoRuntimeUrl(models, "PhotoHair.js");
    const runtime: typeof import("../../internal/photo-runtime/package/detectPhotoHair") =
      await import(/* webpackIgnore: true */ /* @vite-ignore */ url.href);
    signal?.throwIfAborted();
    return runtime.detectPhotoHair(frame, new URL("hair/", url), signal);
  }
}
