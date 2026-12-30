import type { IPhotoDetection } from "../../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorBudget } from "../../../photo/runtime/structures/IPhotoDetectorBudget";
import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "../../../photo/runtime/structures/IPhotoDetectorSession";
import type { IPhotoRegion } from "../../../photo/runtime/structures/IPhotoRegion";
import { runPhotoTask } from "./runPhotoTask";

/** Serialize graph access and dispose an idle subject as soon as it closes. */
export function openPhotoDetector(
  load: (
    signal: AbortSignal,
  ) => Promise<IPhotoDetectorResult<IPhotoDetectorSession>>,
  signal?: AbortSignal,
): Promise<IPhotoDetectorResult<IPhotoDetectorSession>> {
  const lifetime: AbortController = new AbortController();
  let runtime: IPhotoDetectorSession | undefined;
  let active: boolean = false;

  function release(): void {
    const session: IPhotoDetectorSession | undefined = runtime;
    runtime = undefined;
    try {
      session?.close();
    } catch {
      // A faulty engine must not prevent the page from clearing the subject.
    }
  }

  function close(): void {
    if (lifetime.signal.aborted) return;
    lifetime.abort();
    if (!active) release();
  }

  async function run<T>(
    task: () => Promise<IPhotoDetectorResult<T>>,
    stop?: AbortSignal,
  ): Promise<IPhotoDetectorResult<T>> {
    if (lifetime.signal.aborted) throw new Error("The photo detector session is closed");
    if (stop?.aborted) close();
    stop?.addEventListener("abort", close, { once: true });
    try {
      const result: IPhotoDetectorResult<T> = await runPhotoTask(async (): Promise<IPhotoDetectorResult<T>> => {
        active = true;
        try {
          return await task();
        } catch {
          return { success: false, reason: "detector", message: "Photo detection failed" };
        } finally {
          active = false;
          if (lifetime.signal.aborted) release();
        }
      }, lifetime.signal);
      lifetime.signal.throwIfAborted();
      return result;
    } finally {
      stop?.removeEventListener("abort", close);
    }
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
          const limits: IPhotoDetectorBudget = { ...budget };
          const regions: IPhotoRegion | readonly IPhotoRegion[] | null = structuredClone(face);
          return run(() => runtime!.detect(image, limits, regions, lifetime.signal), stop);
        },
        close,
      },
    };
  }, signal);
}
