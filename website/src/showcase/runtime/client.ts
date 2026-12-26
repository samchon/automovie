import type { ISceneRecipe } from "../catalog/stage";
import type { ILoads, IPerformance, Reply, Request } from "./types";

export interface ISession {
  readonly data: IPerformance;
  readLoads(second: number): Promise<ILoads>;
  close(): void;
}

/** The worker keeps its compiled session for load inspections. A new selection cancels it. */
export function open(
  id: string,
  recipe: ISceneRecipe,
  signal: AbortSignal,
  progress: (message: string) => void,
): Promise<ISession> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const worker = new Worker(new URL("./scene.worker.ts", import.meta.url), { type: "module" });
    let opened = false;
    let closed = false;
    let pending: {
      resolve(value: ILoads): void;
      reject(error: Error): void;
    } | undefined;
    const send = (request: Request): void => worker.postMessage(request);
    function close(): void {
      if (closed) return;
      closed = true;
      signal.removeEventListener("abort", close);
      if (opened && !pending) send({ type: "close" });
      else worker.terminate();
      const error = new DOMException("Scene closed.", "AbortError");
      pending?.reject(error);
      pending = undefined;
      reject(error);
    }
    function failed(message: string): void {
      const error = new Error(message);
      if (pending) pending.reject(error);
      else reject(error);
      pending = undefined;
      close();
    }
    signal.addEventListener("abort", close);
    const readLoads = (second: number): Promise<ILoads> =>
      new Promise((resolve, reject) => {
        if (closed) throw new Error("The scene has closed.");
        if (pending) throw new Error("A load reading is already in progress.");
        pending = { resolve, reject };
        send({ type: "loads", second });
      });
    worker.onerror = (event) => failed(event.message);
    worker.onmessageerror = () => failed("The scene could not be transferred.");
    worker.onmessage = ({ data: reply }: MessageEvent<Reply>) => {
      if (closed) return;
      switch (reply.type) {
        case "opened":
          opened = true;
          resolve({ data: reply.data, readLoads, close });
          break;
        case "progress":
          progress(reply.message);
          break;
        case "loads":
          pending?.resolve(reply.data);
          pending = undefined;
          break;
        case "error":
          failed(reply.message);
          break;
      }
    };
    try {
      send({ type: "open", id, recipe });
    } catch (error) {
      reject(error);
      close();
    }
  });
}
