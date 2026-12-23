import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type { IAutoMovieRenderSkinWorkerPort } from "../../scene/mesh/IAutoMovieRenderSkinWorkerPort";
import type { ISkinKeyLanes } from "./ISkinKeyLanes";
import type { ISkinKeyWorkers } from "./ISkinKeyWorkers";
import { shareSkinKeySource } from "./shareSkinKeySource";

/**
 * Open threads that take one key at a time from one queue.
 *
 * Every thread receives a skin at once and prepares it, so all are ready when
 * the first keys show where the next ones lie. A key's result does not depend on
 * the thread. A thread that fails to run gives its key back to the others. The
 * keys fail only once no thread is left.
 */
export function openSkinKeyWorkers(
  create: () => IAutoMovieRenderSkinWorkerPort,
  count: number,
): ISkinKeyWorkers {
  const queue: ITask[] = [];
  const live: Set<IThread> = new Set();
  let skins: number = 0;
  let reason: Error | undefined;
  for (let i: number = 0; i < count; ++i) start();
  return {
    count,
    bind,
    close: (): void => {
      const closed: Error = new Error("The skin workers are closed.");
      for (const { port, task } of live) {
        port.close();
        task?.fail(closed);
      }
      live.clear();
      end(closed);
    },
  };

  function start(): void {
    const thread: IThread = { port: create(), task: undefined };
    live.add(thread);
    thread.port.listen(
      (message: unknown): void => {
        const { task }: IThread = thread;
        thread.task = undefined;
        task?.settle(message as AutoMovieGeometrySkinKeys.IWorkerOutput);
        run();
      },
      (error: Error): void => {
        if (!live.delete(thread)) return;
        thread.port.close();
        if (thread.task !== undefined) queue.unshift(thread.task);
        if (live.size === 0) end(error);
        else run();
      },
    );
  }

  /** Fail the waiting keys and every later one. */
  function end(error: Error): void {
    reason ??= error;
    for (const task of queue.splice(0)) task.fail(reason);
  }

  function run(): void {
    for (const thread of live) {
      if (thread.task !== undefined) continue;
      const task: ITask | undefined = queue.shift();
      if (task === undefined) return;
      thread.task = task;
      thread.port.post(task.input, []);
    }
  }

  function ask<T>(
    input: AutoMovieGeometrySkinKeys.IWorkerInput,
    read: (output: AutoMovieGeometrySkinKeys.IWorkerOutput) => T,
  ): Promise<T> {
    return new Promise<T>((resolve, reject): void => {
      if (reason !== undefined) {
        reject(reason);
        return;
      }
      queue.push({
        input,
        settle: (output: AutoMovieGeometrySkinKeys.IWorkerOutput): void => {
          if (output.type === "failure") reject(new Error(output.message));
          else resolve(read(output));
        },
        fail: reject,
      });
      run();
    });
  }

  function bind(own: AutoMovieGeometrySkinKeys.ISource): ISkinKeyLanes {
    const skin: number = skins++;
    const open: AutoMovieGeometrySkinKeys.IWorkerInput = { type: "open", skin, source: shareSkinKeySource(own) };
    for (const thread of live) thread.port.post(open, []);
    return {
      count,
      solve: (request: AutoMovieGeometrySkinKeys.IRequest): Promise<AutoMovieGeometrySkinKeys.ISurface> =>
        ask(
          { type: "solve", skin, request },
          (output) => (output as Extract<typeof output, { type: "surface" }>).surface,
        ),
      shade: (
        request: AutoMovieGeometrySkinKeys.IRequest,
        offsets: Float64Array | null,
      ): Promise<Int16Array> =>
        ask(
          { type: "shade", skin, request, offsets },
          (output) => (output as Extract<typeof output, { type: "shading" }>).shading,
        ),
      close: (): void => {
        const close: AutoMovieGeometrySkinKeys.IWorkerInput = { type: "close", skin };
        for (const thread of live) thread.port.post(close, []);
      },
    };
  }
}

/** One thread and the key it solves. */
interface IThread {
  readonly port: IAutoMovieRenderSkinWorkerPort;
  task: ITask | undefined;
}

/** One key that waits for a thread. */
interface ITask {
  readonly input: AutoMovieGeometrySkinKeys.IWorkerInput;
  readonly settle: (output: AutoMovieGeometrySkinKeys.IWorkerOutput) => void;
  readonly fail: (error: Error) => void;
}
