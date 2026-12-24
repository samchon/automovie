import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";

import type { IAutoMovieRenderSkinKeyStore } from "../../scene/mesh/IAutoMovieRenderSkinKeyStore";
import type { IAutoMovieRenderSkinWorkerPort } from "../../scene/mesh/IAutoMovieRenderSkinWorkerPort";
import type { ISkinKeyLanes } from "./ISkinKeyLanes";
import type { ISkinKeyWorkers } from "./ISkinKeyWorkers";
import { keepSkinKeys } from "./keepSkinKeys";
import { shareSkinKeySource } from "./shareSkinKeySource";

/**
 * Open threads that take one key at a time from one queue.
 *
 * They start with the first skin that needs one: a store may hold every key.
 *
 * Every thread receives a skin at once and prepares it, so all are ready when
 * the first keys show where the next ones lie. They keep it once its motion is
 * prepared, so the next motion of the same skin starts at once, and forget it when
 * another skin comes. A key's result does not depend on the thread. A thread that fails to run gives its key back to the others. The
 * keys fail only once no thread is left.
 */
export function openSkinKeyWorkers(
  create: () => IAutoMovieRenderSkinWorkerPort,
  count: number,
  store?: IAutoMovieRenderSkinKeyStore,
): ISkinKeyWorkers {
  const queue: ITask[] = [];
  const live: Set<IThread> = new Set();
  let skins: number = 0;
  /** The skins that the threads hold. */
  const held: Set<IHeldSkin> = new Set();
  let reason: Error | undefined;
  let started: boolean = false;
  return {
    count,
    bind: (source: AutoMovieGeometrySkinKeys.ISource): ISkinKeyLanes =>
      store === undefined
        ? bind(source)
        : keepSkinKeys(source, (): ISkinKeyLanes => bind(source), count, store),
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
    if (!started && reason === undefined)
      for (
      let i: number = 0;
      i < count;
      ++i
    )
      start();
    started = true;
    const one: IHeldSkin = [...held].find(({ source }): boolean => source === own) ??
      hold(own);
    ++one.motions;
    const { skin }: IHeldSkin = one;
    return {
      count,
      solve: (
        request: AutoMovieGeometrySkinKeys.IRequest,
      ): Promise<AutoMovieGeometrySkinKeys.ISurface> =>
        ask(
          { type: "solve", skin, request },
          (output) => (output as Extract<typeof output, { type: "surface" }>).surface,
        ),
      shade: (
        request: AutoMovieGeometrySkinKeys.IRequest,
        { offsets }: AutoMovieGeometrySkinKeys.ISurface,
      ): Promise<Int16Array> =>
        ask(
          { type: "shade", skin, request, offsets },
          (output) => (output as Extract<typeof output, { type: "shading" }>).shading,
        ),
      close: (): void => void --one.motions,
    };
  }

  /** Give the threads a skin, in place of those that no motion needs any more. */
  function hold(source: AutoMovieGeometrySkinKeys.ISource): IHeldSkin {
    for (const old of held) {
      if (old.motions !== 0) continue;
      held.delete(old);
      tell({ type: "close", skin: old.skin });
    }
    const one: IHeldSkin = { source, skin: skins++, motions: 0 };
    held.add(one);
    tell({ type: "open", skin: one.skin, source: shareSkinKeySource(source) });
    return one;
  }

  function tell(message: AutoMovieGeometrySkinKeys.IWorkerInput): void {
    for (const { port } of live) port.post(message, []);
  }
}

/** A skin that every thread holds. */
interface IHeldSkin {
  readonly source: AutoMovieGeometrySkinKeys.ISource;

  /** Its number in the messages. */
  readonly skin: number;

  /** How many motions are being prepared from it. */
  motions: number;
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
