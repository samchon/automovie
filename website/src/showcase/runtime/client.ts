import type { ISceneRecipe } from "../catalog/stage";
import type { ILoads, ISession, Reply, Request } from "./types";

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
    const pending = new Map<number, {
      resolve(value: ILoads): void;
      reject(error: Error): void;
    }[]>();
    const send = (request: Request): void => worker.postMessage(request);
    function close(): void {
      if (closed) return;
      closed = true;
      signal.removeEventListener("abort", close);
      if (opened && !pending.size) send({ type: "close" });
      else worker.terminate();
      const error = new DOMException("Scene closed.", "AbortError");
      for (const listeners of pending.values())
        for (const listener of listeners) listener.reject(error);
      pending.clear();
      reject(error);
    }
    function failed(message: string): void {
      const error = new Error(message);
      for (const listeners of pending.values())
        for (const listener of listeners) listener.reject(error);
      pending.clear();
      reject(error);
      close();
    }
    signal.addEventListener("abort", close);
    const readLoads = (second: number): Promise<ILoads> =>
      new Promise((resolve, reject) => {
        if (closed) throw new Error("The scene has closed.");
        const listeners = pending.get(second);
        if (listeners) {
          listeners.push({ resolve, reject });
          return;
        }
        pending.set(second, [{ resolve, reject }]);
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
          for (const listener of pending.get(reply.data.second) ?? []) listener.resolve(reply.data);
          pending.delete(reply.data.second);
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
