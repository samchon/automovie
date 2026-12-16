import type { IPhotoDetection } from "../../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorBudget } from "../../../photo/runtime/structures/IPhotoDetectorBudget";
import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "../../../photo/runtime/structures/IPhotoDetectorSession";
import type { IPhotoRegion } from "../../../photo/runtime/structures/IPhotoRegion";
import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";
import type { IPhotoDetectorHost } from "./IPhotoDetectorHost";
import type { IPhotoDetectorRequest } from "./IPhotoDetectorRequest";
import type { IPhotoDetectorResponse } from "./IPhotoDetectorResponse";
import type { IPhotoDetectorWorker } from "./IPhotoDetectorWorker";

/** A request waiting for its answer. */
interface IPending {
  /** Settle with the worker's answer or a failure. */
  settle(response: IPhotoDetectorResponse): void;

  /** Reject because the session closed first. */
  abandon(error: DOMException): void;
}

/**
 * Start one worker, load its detectors and hand back the session.
 *
 * Requests carry ordinals, and an answer whose ordinal no longer waits is
 * dropped, so a closed session never delivers a late result. Closing
 * terminates the worker: TF.js cannot interrupt a running graph, and only
 * termination frees its tensors and downloads at once.
 *
 * @param host Where the worker starts.
 * @param models The models root on the page's origin.
 * @param backend The backend to run.
 * @param signal Aborting it before the detectors load terminates the worker.
 * @returns The session, or why loading failed.
 * @throws {DOMException} An `AbortError` when `signal` aborts first.
 */
export function openPhotoDetector(
  host: IPhotoDetectorHost,
  models: string,
  backend: PhotoDetectorBackend,
  signal?: AbortSignal,
): Promise<IPhotoDetectorResult<IPhotoDetectorSession>> {
  if (signal?.aborted === true) return Promise.reject(aborted());
  const pending: Map<number, IPending> = new Map();
  let next: number = 0;
  let closed: boolean = false;
  const worker: IPhotoDetectorWorker = host.spawn(
    (response: IPhotoDetectorResponse): void => {
      const waiting: IPending | undefined = pending.get(response.id);
      if (waiting === undefined) return;
      pending.delete(response.id);
      waiting.settle(response);
    },
    // Every waiting request fails with the worker, which is then released.
    // The browser's error text can quote the failing code, so it is dropped.
    (): void => {
      const waiting: [number, IPending][] = [...pending.entries()];
      pending.clear();
      close();
      for (const [id, entry] of waiting)
        entry.settle({
          type: "failed",
          id,
          reason: "worker",
          message: "The photo detector worker stopped with an error",
        });
    },
  );

  function close(): void {
    if (closed) return;
    closed = true;
    worker.terminate();
    const waiting: IPending[] = [...pending.values()];
    pending.clear();
    const error: DOMException = aborted();
    for (const entry of waiting) entry.abandon(error);
  }

  /** Send one request and wait for its answer, or for the session to close. */
  function send(
    request: IPhotoDetectorRequest,
    stop: AbortSignal | undefined,
  ): Promise<IPhotoDetectorResponse> {
    return new Promise(
      (
        resolve: (response: IPhotoDetectorResponse) => void,
        reject: (error: unknown) => void,
      ): void => {
        function detach(): void {
          stop?.removeEventListener("abort", close);
        }
        pending.set(request.id, {
          settle(response: IPhotoDetectorResponse): void {
            detach();
            resolve(response);
          },
          abandon(error: DOMException): void {
            detach();
            reject(error);
          },
        });
        stop?.addEventListener("abort", close, { once: true });
        worker.postMessage(request);
      },
    );
  }

  const session: IPhotoDetectorSession = {
    detect(
      image: Blob,
      budget: IPhotoDetectorBudget,
      face: IPhotoRegion | null,
      stop?: AbortSignal,
    ): Promise<IPhotoDetectorResult<IPhotoDetection>> {
      if (closed)
        return Promise.reject(new Error("The photo detector session is closed"));
      if (stop?.aborted === true) {
        close();
        return Promise.reject(aborted());
      }
      return send({ type: "detect", id: next++, image, budget, face }, stop).then(
        (response: IPhotoDetectorResponse): IPhotoDetectorResult<IPhotoDetection> => {
          if (response.type === "detected")
            return { success: true, value: response.detection };
          if (response.type === "failed")
            return { success: false, reason: response.reason, message: response.message };
          throw new Error("The photo detector answered a photo with a load");
        },
      );
    },
    close,
  };

  return send({ type: "load", id: next++, models, backend }, signal).then(
    (response: IPhotoDetectorResponse): IPhotoDetectorResult<IPhotoDetectorSession> => {
      if (response.type === "loaded") return { success: true, value: session };
      close();
      if (response.type === "failed")
        return { success: false, reason: response.reason, message: response.message };
      throw new Error("The photo detector answered its load with a detection");
    },
  );
}

/** The caller stopped waiting before the answer arrived. */
function aborted(): DOMException {
  return new DOMException("The photo detector session closed", "AbortError");
}
