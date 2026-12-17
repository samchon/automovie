import type { IPhotoHairResult } from "../../../photo/runtime/structures/IPhotoHairResult";
import { photoRuntimeUrl } from "../photo-model/photoRuntimeUrl";

/** Cancellation terminates synchronous CPU kernels as well as pending fetches. */
export async function runPhotoHairWorker(
  frame: ImageData,
  models: string,
  signal?: AbortSignal,
): Promise<IPhotoHairResult> {
  signal?.throwIfAborted();
  if (frame.width !== 512 || frame.height !== 512)
    throw new Error("Invalid hair input");
  const worker: Worker = new Worker(
    photoRuntimeUrl(models, "PhotoHairWorker-v1.js"),
    { type: "module" },
  );
  let stop: (() => void) | undefined;
  try {
    return await new Promise<IPhotoHairResult>((resolve, reject): void => {
      function fail(): void {
        reject(new Error("Hair segmentation failed."));
      }
      stop = (): void => reject(signal?.reason);
      signal?.addEventListener("abort", stop, { once: true });
      worker.onerror = fail;
      worker.onmessageerror = fail;
      worker.onmessage = (
        event: MessageEvent<IPhotoHairResult | null>,
      ): void => {
        if (event.data) resolve(event.data);
        else fail();
      };
      worker.postMessage(frame);
    });
  } finally {
    if (stop) signal?.removeEventListener("abort", stop);
    worker.terminate();
  }
}
