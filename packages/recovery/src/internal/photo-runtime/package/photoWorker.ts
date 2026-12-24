import type { IPhotoDetection } from "../../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectors } from "../photo-detector/IPhotoDetectors";
import type { IPhotoWorkerRequest } from "../photo-detector/IPhotoWorkerRequest";
import { detectPhoto } from "../photo-detector/detectPhoto";
import { loadPhotoModels } from "./loadPhotoModels";

let detectors: IPhotoDetectors | undefined;

/** Only structured-cloneable detector results leave the worker. */
function reply(result: IPhotoDetectorResult<IPhotoDetection | null>): void {
  const masks: Set<ArrayBuffer> = new Set();
  if (result.success)
    for (const { silhouette } of result.value?.instances ?? [])
      if (silhouette) masks.add(silhouette.probabilities.buffer);
  self.postMessage(result, { transfer: [...masks] });
}

// Each worker belongs to one session. Termination cancels outstanding graphs
// and releases the worker's network requests, tensors and image buffers.
self.onmessage = async (
  event: MessageEvent<IPhotoWorkerRequest>,
): Promise<void> => {
  const input: IPhotoWorkerRequest = event.data;
  try {
    if (input.type === "open") {
      const opened: IPhotoDetectorResult<IPhotoDetectors> =
        await loadPhotoModels(input, new AbortController().signal);
      if (opened.success) detectors = opened.value;
      reply(opened.success ? { success: true, value: null } : opened);
      return;
    }
    if (!detectors) throw new Error("Photo detector is not ready.");
    reply(await detectPhoto(detectors, input));
  } catch {
    reply({ success: false, reason: "detector", message: "Photo detection failed." });
  }
};
