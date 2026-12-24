import type { IPhotoDetection } from "../../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorBudget } from "../../../photo/runtime/structures/IPhotoDetectorBudget";
import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "../../../photo/runtime/structures/IPhotoDetectorSession";
import type { IPhotoRegion } from "../../../photo/runtime/structures/IPhotoRegion";
import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";

// GPU dispatch and callers sharing a runtime serialize across subjects.
const shared = { tail: Promise.resolve() };

// These backends compute on their worker's own thread. Any other one may
// reach a device that all workers of the page share.
const OWN_THREAD: ReadonlySet<PhotoDetectorBackend> = new Set(["cpu", "wasm"]);

/**
 * Serialize backend selection and inference within each worker. A second
 * worker whose backend computes on its own thread owns a separate graph,
 * tensor registry and response channel, and runs beside the first.
 *
 * Cancel pending answers and signal the runtime immediately. Queue disposal
 * after the outstanding call settles. A worker terminates on the signal.
 */
export function openPhotoDetector(
  load: (
    signal: AbortSignal,
  ) => Promise<IPhotoDetectorResult<IPhotoDetectorSession>>,
  signal?: AbortSignal,
  workerBackend?: PhotoDetectorBackend,
): Promise<IPhotoDetectorResult<IPhotoDetectorSession>> {
  const queue = workerBackend !== undefined && OWN_THREAD.has(workerBackend)
    ? { tail: Promise.resolve() }
    : shared;
  const lifetime: AbortController = new AbortController();
  let runtime: IPhotoDetectorSession | undefined;

  function close(): void {
    if (lifetime.signal.aborted) return;
    lifetime.abort();
    queue.tail = queue.tail.then((): void => {
      const active: IPhotoDetectorSession | undefined = runtime;
      runtime = undefined;
      active?.close();
    }).catch((): void => {
      // A failed release cannot prevent the next subject from loading.
    });
  }

  function run<T>(
    task: () => Promise<IPhotoDetectorResult<T>>,
    stop?: AbortSignal,
  ): Promise<IPhotoDetectorResult<T>> {
    if (lifetime.signal.aborted)
      return Promise.reject(new Error("The photo detector session is closed"));
    if (stop?.aborted) {
      close();
      return Promise.reject(lifetime.signal.reason);
    }
    return new Promise<IPhotoDetectorResult<T>>((resolve, reject): void => {
      function abort(): void {
        stop?.removeEventListener("abort", close);
        reject(lifetime.signal.reason);
      }
      stop?.addEventListener("abort", close, { once: true });
      lifetime.signal.addEventListener("abort", abort, { once: true });
      queue.tail = queue.tail.then(async (): Promise<void> => {
        if (lifetime.signal.aborted) return;
        try {
          resolve(await task());
        } catch {
          resolve({ success: false, reason: "detector", message: "Photo detection failed" });
        } finally {
          stop?.removeEventListener("abort", close);
          lifetime.signal.removeEventListener("abort", abort);
        }
      });
    });
  }

  return run<IPhotoDetectorSession>(async () => {
    const loaded: IPhotoDetectorResult<IPhotoDetectorSession> = await load(lifetime.signal);
    if (!loaded.success) return loaded;
    runtime = loaded.value;
    return {
      success: true,
      value: {
        detect(
          image: Blob,
          budget: IPhotoDetectorBudget,
          face: IPhotoRegion | readonly IPhotoRegion[] | null,
          stop?: AbortSignal,
        ): Promise<IPhotoDetectorResult<IPhotoDetection>> {
          return run(() => runtime!.detect(image, budget, face, lifetime.signal), stop);
        },
        close,
      },
    };
  }, signal);
}
