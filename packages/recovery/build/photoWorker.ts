import type { IPhotoWorkerRequest } from "../src/internal/photo-runtime/photo-detector/IPhotoWorkerRequest";
import { loadPhotoModels } from "../src/internal/photo-runtime/package/loadPhotoModels";
import type { IPhotoDetection } from "../src/photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorResult } from "../src/photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "../src/photo/runtime/structures/IPhotoDetectorSession";

let session: IPhotoDetectorSession | undefined;

/** Only structured-cloneable detector results leave the worker. */
function reply(result: IPhotoDetectorResult<IPhotoDetection | null>): void {
  const mask: ArrayBuffer | undefined =
    result.success ? result.value?.person?.silhouette.probabilities.buffer : undefined;
  self.postMessage(result, { transfer: mask ? [mask] : [] });
}

// Each worker belongs to one session. Termination cancels outstanding graphs
// and releases the worker's network requests, tensors and image buffers.
self.onmessage = async (event: MessageEvent<IPhotoWorkerRequest>): Promise<void> => {
  const input: IPhotoWorkerRequest = event.data;
  try {
    if (input.type === "open") {
      const opened: IPhotoDetectorResult<IPhotoDetectorSession> =
        await loadPhotoModels(input.models, input.backend, new AbortController().signal);
      if (opened.success) session = opened.value;
      reply(opened.success ? { success: true, value: null } : opened);
      return;
    }
    if (!session) throw new Error("Photo detector is not ready.");
    reply(await session.detect(input.image, input.budget, input.face));
  } catch {
    reply({ success: false, reason: "detector", message: "Photo detection failed." });
  }
};
