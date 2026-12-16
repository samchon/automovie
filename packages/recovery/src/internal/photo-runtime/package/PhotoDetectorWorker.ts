// The photo detector worker's entry, started by `PhotoDetector.open`. It
// loads BlazePose and Face Mesh once, then reads one photo per request in
// arrival order. Photos, pixels and detections leave this worker only in its
// answers to the page.
import "@tensorflow/tfjs-backend-cpu";
import "@tensorflow/tfjs-backend-webgl";

import { detectPhoto } from "../photo-detector/detectPhoto";
import type { IPhotoDetectorFailedResponse } from "../photo-detector/IPhotoDetectorFailedResponse";
import type { IPhotoDetectorRequest } from "../photo-detector/IPhotoDetectorRequest";
import type { IPhotoDetectorResponse } from "../photo-detector/IPhotoDetectorResponse";
import type { IPhotoDetectors } from "../photo-detector/IPhotoDetectors";
import { loadPhotoDetectors } from "../photo-detector/loadPhotoDetectors";
import type { IPhotoDetection } from "../../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorFailure } from "../../../photo/runtime/structures/IPhotoDetectorFailure";
import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";

/** The worker's global scope, as far as this entry uses it. */
interface IScope {
  /** The worker script's URL. */
  location: { href: string };

  /** Called with each request. */
  onmessage: ((event: MessageEvent<IPhotoDetectorRequest>) => void) | null;

  /** Send an answer, moving the buffers it names instead of copying them. */
  postMessage(message: IPhotoDetectorResponse, transfer: Transferable[]): void;
}

const scope: IScope = self as unknown as IScope;
let detectors: IPhotoDetectors | null = null;

// Requests run one after another: each photo resets the detectors, which
// another photo's interleaved reads would otherwise disturb. Every step
// settles, so one failure never stalls the requests behind it.
let queue: Promise<void> = Promise.resolve();

scope.onmessage = (event: MessageEvent<IPhotoDetectorRequest>): void => {
  const request: IPhotoDetectorRequest = event.data;
  queue = queue
    .then((): Promise<void> => answer(request))
    .catch((): void =>
      scope.postMessage(
        failed(request.id, {
          success: false,
          reason: "detector",
          message: "The photo detector worker failed to answer",
        }),
        [],
      ),
    );
};

/** Handle one request and post its answer. */
async function answer(request: IPhotoDetectorRequest): Promise<void> {
  if (request.type === "load") {
    if (detectors !== null) {
      detectors.pose.dispose();
      detectors.face.dispose();
      detectors = null;
    }
    const loaded: IPhotoDetectorResult<IPhotoDetectors> = await loadPhotoDetectors(
      request,
      scope.location.href,
    );
    if (!loaded.success) return scope.postMessage(failed(request.id, loaded), []);
    detectors = loaded.value;
    return scope.postMessage(
      { type: "loaded", id: request.id, backend: loaded.value.backend },
      [],
    );
  }
  if (detectors === null)
    return scope.postMessage(
      failed(request.id, {
        success: false,
        reason: "model",
        message: "The detectors are not loaded",
      }),
      [],
    );
  const detected: IPhotoDetectorResult<IPhotoDetection> = await detectPhoto(
    detectors,
    request,
  );
  if (!detected.success) return scope.postMessage(failed(request.id, detected), []);
  scope.postMessage(
    { type: "detected", id: request.id, detection: detected.value },
    detected.value.person === null
      ? []
      : [detected.value.person.silhouette.probabilities.buffer],
  );
}

/** The response carrying a failure. */
function failed(id: number, failure: IPhotoDetectorFailure): IPhotoDetectorFailedResponse {
  return { type: "failed", id, reason: failure.reason, message: failure.message };
}
