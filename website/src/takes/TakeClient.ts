import type {
  IPlaygroundComposition,
  ITakeRequest,
  ITakeResponse,
  IVerdictsReady,
} from "@automovie/gallery";
import type { ITakeClient } from "./internal/take-client/ITakeClient";
import { createTakeClient } from "./internal/take-client/createTakeClient";
import type { ITakeResult } from "./structures/ITakeResult";

/** Shared scene and playground requests with in-flight deduplication. */
export namespace TakeClient {
  /** What computing a composition gives. */
  export type Result = ITakeResult;

  const client: ITakeClient = createTakeClient(
    async (): Promise<(request: ITakeRequest) => ITakeResponse> => {
      // Give the browser a turn for input and drawing between synchronous takes.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      return (await import("@automovie/gallery/compute")).TakeCompute.answer;
    },
  );

  /**
   * Compute a composition's take, sharing any identical in-flight request.
   *
   * @param key The composition's identity at `fps`, computed once by its
   *   owner; equal keys name equal compositions.
   * @param composition The composition.
   * @param fps Frames a second of its track.
   * @param signal Aborted when the caller stops waiting.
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
