import type { IPhotoDetection } from "../../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "../../../photo/runtime/structures/IPhotoDetectorSession";
import { PHOTO_DETECTOR_FAILURE_REASONS } from "../../../photo/runtime/structures/PHOTO_DETECTOR_FAILURE_REASONS";
import type { IPhotoWorker } from "./IPhotoWorker";
import type { IPhotoWorkerOpen } from "./IPhotoWorkerOpen";
import type { IPhotoWorkerRequest } from "./IPhotoWorkerRequest";

/** The enclosing detector queue permits only one outstanding reply. */
export async function openPhotoWorker(
  worker: IPhotoWorker,
  request: IPhotoWorkerOpen,
  signal: AbortSignal,
): Promise<IPhotoDetectorResult<IPhotoDetectorSession>> {
  let closed: boolean = false;
  function close(): void {
    if (closed) return;
    closed = true;
    signal.removeEventListener("abort", close);
    worker.terminate();
  }
  function send<T>(
    input: IPhotoWorkerRequest,
  ): Promise<IPhotoDetectorResult<T>> {
    return new Promise((resolve, reject): void => {
      function release(): void {
        signal.removeEventListener("abort", abort);
        worker.removeEventListener("message", receive);
        worker.removeEventListener("messageerror", fail);
        worker.removeEventListener("error", fail);
      }
      function abort(): void {
        release();
        close();
        reject(signal.reason);
      }
      function fail(): void {
        release();
        close();
        resolve({ success: false, reason: "detector", message: "The photo worker failed." });
      }
      function receive(event: Event): void {
        if (!(event instanceof MessageEvent)) return fail();
        const reply: IPhotoDetectorResult<IPhotoDetection | null> = event.data;
        if (reply?.success === true) {
          const value: IPhotoDetection | null = reply.value;
          if (input.type === "open" ? value !== null :
            !value || value.backend !== request.backend ||
            !Number.isSafeInteger(value.width) || value.width <= 0 ||
            !Number.isSafeInteger(value.height) || value.height <= 0 ||
            !Array.isArray(value.instances) ||
            typeof value.face !== "object" || typeof value.person !== "object") return fail();
        } else if (reply?.success !== false || typeof reply.message !== "string" ||
            !PHOTO_DETECTOR_FAILURE_REASONS.includes(reply.reason))
          return fail();
        release();
        resolve(event.data);
      }
      if (signal.aborted) {
        abort();
        return;
      }
      if (closed) {
        fail();
        return;
      }
      signal.addEventListener("abort", abort);
      worker.addEventListener("error", fail);
      worker.addEventListener("messageerror", fail);
      worker.addEventListener("message", receive);
      try {
        worker.postMessage(input);
      } catch {
        fail();
      }
    });
  }
  // A different subject can occupy the shared inference queue indefinitely.
  // Do not retain this subject's idle worker until that graph finishes.
  signal.addEventListener("abort", close, { once: true });
  const ready: IPhotoDetectorResult<null> = await send<null>(request);
  if (!ready.success) {
    close();
    return ready;
  }
  return {
    success: true,
    value: {
      detect(image, budget, face) {
        return send<IPhotoDetection>({
          type: "detect",
          image,
          budget,
          regions: face === null ? [] : "length" in face ? face : [face],
        });
      },
      close,
    },
  };
}
