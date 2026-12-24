import { openSkinKeyWorkers } from "../../internal/skeletal-pose/openSkinKeyWorkers";
import type { IAutoMovieRenderSkinWorkerPort } from "./IAutoMovieRenderSkinWorkerPort";
import type { IAutoMovieRenderSkinWorkers } from "./IAutoMovieRenderSkinWorkers";
import type { IAutoMovieRenderSkinWorkersProps } from "./IAutoMovieRenderSkinWorkersProps";

/** Threads that solve a skin's correctives and contact before a motion plays. */
export namespace AutoMovieRenderSkinWorkers {
  /** Where a page of the host finds the program of its threads. */
  export const ROUTE: string = "/__automovie/skin-worker.js";

  /** Where the host keeps solved poses, each under its address. */
  export const STORE: string = "/__automovie/skin-keys/";

  /** Open the threads. The caller closes them once its motions are prepared. */
  export function open(
    props: IAutoMovieRenderSkinWorkersProps,
  ): IAutoMovieRenderSkinWorkers {
    const count: number = props.count ?? defaultCount();
    if (!Number.isInteger(count) || count < 1)
      throw new Error("Skin workers need a positive count.");
    return openSkinKeyWorkers(
      (): IAutoMovieRenderSkinWorkerPort => props.create(),
      count,
      props.store,
    );
  }

  /**
   * Open the threads of a page that the host serves, which keeps what they solve.
   *
   * All of them run the text that the page has read once, so the program that
   * names a stored key is the one that solved it.
   */
  export function browse(): IAutoMovieRenderSkinWorkers {
    const program: Promise<string> = request(ROUTE).then(
      (answer): Promise<string> => answer.text(),
    );
    // Whoever needs the program meets the failure.
    program.catch((): void => undefined);
    let url: Promise<string> | undefined;
    return open({
      create: (): IAutoMovieRenderSkinWorkerPort => {
        url ??= program.then((text): string =>
          URL.createObjectURL(new Blob([text], { type: "text/javascript" })),
        );
        const started: Promise<Worker> = url.then((at): Worker => new Worker(at, { type: "module" }));
        // `listen` tells why a thread does not start. Nothing else reaches it then.
        const worker: Promise<Worker | undefined> = started.catch((): undefined => undefined);
        return {
          post: (message: unknown, moved: ArrayBuffer[]): void =>
            void worker.then((thread): void => thread?.postMessage(message, moved)),
          listen: (receive, fail): void => {
            started.catch(fail);
            void worker.then((thread): void => {
              if (thread === undefined) return;
              thread.onmessage = (event: MessageEvent<unknown>): void => receive(event.data);
              thread.onmessageerror = (): void => fail(new Error("A skin worker's answer is unreadable."));
              thread.onerror = (event: ErrorEvent): void =>
                fail(new Error(event.message || "The skin worker does not run."));
            });
          },
          close: (): void => void worker.then((thread): void => thread?.terminate()),
        };
      },
      store: {
        program,
        read: async (
          address: string,
        ): Promise<Uint8Array<ArrayBuffer> | null> => {
          const answer: Response = await request(STORE + address);
          return answer.status === 204 ? null : new Uint8Array(await answer.arrayBuffer());
        },
        write: async (
          address: string,
          bytes: Uint8Array<ArrayBuffer>,
        ): Promise<void> => {
          await request(STORE + address, { method: "PUT", body: bytes });
        },
      },
    });
  }

  async function request(
    url: string,
    init: RequestInit = {},
  ): Promise<Response> {
    const answer: Response = await fetch(url, { cache: "no-store", ...init });
    if (!answer.ok)
      throw new Error(`${url} answers with HTTP ${answer.status}.`);
    return answer;
  }

  function defaultCount(): number {
    const threads: number = globalThis.navigator?.hardwareConcurrency ?? 2;
    return Math.max(1, Math.min(4, Math.floor(threads / 2)));
  }
}
