import { openSkinKeyWorkers } from "../../internal/skeletal-pose/openSkinKeyWorkers";
import type { IAutoMovieRenderSkinWorkerPort } from "./IAutoMovieRenderSkinWorkerPort";
import type { IAutoMovieRenderSkinWorkers } from "./IAutoMovieRenderSkinWorkers";
import type { IAutoMovieRenderSkinWorkersProps } from "./IAutoMovieRenderSkinWorkersProps";

/** Threads that solve a skin's correctives and contact before a motion plays. */
export namespace AutoMovieRenderSkinWorkers {
  /** Where a page of the host finds the program of its threads. */
  export const ROUTE: string = "/__automovie/skin-worker.js";

  /** Start the threads. The caller closes them once its motions are prepared. */
  export function open(
    props: IAutoMovieRenderSkinWorkersProps,
  ): IAutoMovieRenderSkinWorkers {
    const count: number = props.count ?? defaultCount();
    if (!Number.isInteger(count) || count < 1)
      throw new Error("Skin workers need a positive count.");
    return openSkinKeyWorkers(
      (): IAutoMovieRenderSkinWorkerPort => props.create(),
      count,
    );
  }

  /**
   * Start the threads of a page that the host serves.
   *
   * @param url The threads' program, a module that calls
   * `AutoMovieGeometrySkinKeys.serve`.
   */
  export function browse(url: string | URL = ROUTE): IAutoMovieRenderSkinWorkers {
    return open({
      create: (): IAutoMovieRenderSkinWorkerPort => {
        const worker: Worker = new Worker(url, { type: "module" });
        return {
          post: (message: unknown, moved: ArrayBuffer[]): void =>
            worker.postMessage(message, moved),
          listen: (receive, fail): void => {
            worker.onmessage = (event: MessageEvent<unknown>): void => receive(event.data);
            worker.onmessageerror = (): void => fail(new Error("A skin worker's answer is unreadable."));
            worker.onerror = (event: ErrorEvent): void =>
              fail(new Error(event.message || `The skin worker ${url} does not run.`));
          },
          close: (): void => worker.terminate(),
        };
      },
    });
  }

  function defaultCount(): number {
    const threads: number = globalThis.navigator?.hardwareConcurrency ?? 2;
    return Math.max(1, Math.min(4, Math.floor(threads / 2)));
  }
}
