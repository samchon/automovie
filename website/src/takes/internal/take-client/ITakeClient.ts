import type { IPlaygroundComposition, IVerdictsReady } from "@automovie/gallery";
import type { ITakeResult } from "../../structures/ITakeResult";

/** Shared in-flight take requests. */
export interface ITakeClient {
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
  take(
    key: string,
    composition: IPlaygroundComposition,
    fps: number,
    signal?: AbortSignal,
    preview?: boolean,
  ): Promise<ITakeResult>;

  /**
   * Read every physical bound on a composition's performance.
   *
   * @param composition The composition.
   * @returns The report and the packages' findings, including any partial report.
   * @throws {Error} When loading or computing the report fails.
   */
  verdicts(
    composition: IPlaygroundComposition,
  ): Promise<IVerdictsReady["verdicts"]>;
}
