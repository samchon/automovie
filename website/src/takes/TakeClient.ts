import type {
  IPlaygroundComposition,
  ITakeRequest,
  ITakeResponse,
  IVerdictsReady,
} from "@automovie/gallery";
import { createCostCache } from "./internal/cost-cache/createCostCache";
import type { ITakeClient } from "./internal/take-client/ITakeClient";
import { createTakeClient } from "./internal/take-client/createTakeClient";
import type { ITakeResult } from "./structures/ITakeResult";

/** Shared scene and playground requests with a bounded cache of recent results. */
export namespace TakeClient {
  /** What computing a composition gives. */
  export type Result = ITakeResult;

  /** Motion data bytes the page retains across recent results. */
  const MAX_RETAINED_BYTES: number = 32 * 1024 * 1024;

  /** Recent results the page retains, whatever their bytes. */
  const MAX_RETAINED_ENTRIES: number = 64;

  const client: ITakeClient = createTakeClient(
    async (): Promise<(request: ITakeRequest) => ITakeResponse> => {
      // Give the browser a turn for input and drawing between synchronous takes.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      return (await import("@automovie/gallery/compute")).TakeCompute.answer;
    },
    createCostCache<Result>(MAX_RETAINED_BYTES, MAX_RETAINED_ENTRIES),
  );

  /**
   * Compute a composition's take, or read it from this page's cache.
   *
   * @param key The composition's identity at `fps`, computed once by its
   *   owner; equal keys name equal compositions.
   * @param composition The composition.
   * @param fps Frames a second of its track.
   * @param signal Aborted when the caller stops waiting. A started take
   *   still runs and can be reused.
   * @param preview Whether to request a failed performance's drawable value.
   * @returns The take or the packages' refusal.
   * @throws {DOMException} An `AbortError` when `signal` aborts first.
   * @throws {Error} When loading or computing a take fails.
   */
  export function take(
    key: string,
    composition: IPlaygroundComposition,
    fps: number,
    signal?: AbortSignal,
    preview?: boolean,
  ): Promise<Result> {
    return client.take(key, composition, fps, signal, preview);
  }

  /**
   * Read every physical bound on a composition's performance.
   *
   * @param composition The composition.
   * @returns The report and the packages' findings, including any partial report.
   * @throws {Error} When loading or computing the report fails.
   */
  export function verdicts(
    composition: IPlaygroundComposition,
  ): Promise<IVerdictsReady["verdicts"]> {
    return client.verdicts(composition);
  }
}
