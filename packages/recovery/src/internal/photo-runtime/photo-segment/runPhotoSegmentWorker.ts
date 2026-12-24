import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoSegmentation } from "../../../photo/runtime/structures/IPhotoSegmentation";
import type { IPhotoSegmenterSpec } from "../../../photo/runtime/structures/IPhotoSegmenterSpec";
import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";
import { photoRuntimeUrl } from "../photo-model/photoRuntimeUrl";
import type { IPhotoSegmentRequest } from "./IPhotoSegmentRequest";

/**
 * Segment one photo in a worker of its own.
 *
 * Cancellation terminates synchronous CPU kernels as well as pending fetches.
 *
 * @throws {Error} When the worker or the model fails, with its message.
 */
export async function runPhotoSegmentWorker(
  image: ImageData,
  models: string,
  spec: IPhotoSegmenterSpec,
  backend: PhotoDetectorBackend,
  signal?: AbortSignal,
): Promise<IPhotoSegmentation> {
  signal?.throwIfAborted();
  const url: URL = photoRuntimeUrl(models, "PhotoSegmentWorker.js");
  const worker: Worker = new Worker(url, { type: "module" });
  let stop: (() => void) | undefined;
  try {
    return await new Promise<IPhotoSegmentation>((resolve, reject): void => {
      function fail(message: string): void {
        reject(new Error(`Photo segmentation failed: ${message}`));
      }
      stop = (): void => reject(signal?.reason);
      signal?.addEventListener("abort", stop, { once: true });
      worker.onerror = (): void => fail(`${url.href} did not run`);
      worker.onmessageerror = (): void => fail("the worker's answer could not be read");
      worker.onmessage = (
        event: MessageEvent<IPhotoDetectorResult<IPhotoSegmentation>>,
      ): void => {
        if (event.data.success) resolve(event.data.value);
        else fail(event.data.message);
      };
      const request: IPhotoSegmentRequest = { image, models: new URL(".", url).href, spec, backend };
      worker.postMessage(request);
    });
  } finally {
    if (stop) signal?.removeEventListener("abort", stop);
    worker.terminate();
  }
}
