import { build, type BuildOptions, type BuildResult } from "esbuild";
import assert from "node:assert/strict";
import { Worker } from "node:worker_threads";

import type { IProfileCase, IProfileCheckpoint, IProfileResult, IProfileRow, IProfileStage } from "./profileTypes.mjs";

/** A deadline applies to one running take. Queued takes have no clock. */
function receive<T extends object>(worker: Worker, deadlineMs: number, progress?: (event: IProfileStage | IProfileCheckpoint) => void): Promise<T> {
  return new Promise<T>((resolve, reject): void => {
    function clear(): void {
      clearTimeout(timer);
      worker.off("message", message);
      worker.off("error", failure);
      worker.off("exit", exit);
    }
    function message(value: T | IProfileStage | IProfileCheckpoint): void {
      if ("stage" in value || "placement" in value) {
        progress?.(value);
        return;
      }
      clear();
      resolve(value);
    }
    function failure(error: Error): void {
      clear();
      reject(error);
    }
    function exit(code: number): void {
      failure(new Error("Motion worker exited with code " + code));
    }
    const timer: NodeJS.Timeout = setTimeout((): void => {
      failure(new Error("Motion profile deadline exceeded", { cause: "timeout" }));
    }, deadlineMs);
    worker.on("message", message);
    worker.once("error", failure);
    worker.once("exit", exit);
  });
}

/** Bundle a worker entry that serves profile jobs into one evaluable script. */
export async function bundleProfileWorker(entry: Pick<BuildOptions, "entryPoints" | "stdin">): Promise<string> {
  const result: BuildResult = await build({
    ...entry,
    bundle: true,
    write: false,
    format: "cjs",
    platform: "node",
    target: "node22",
  });
  return result.outputFiles![0]!.text;
}

/** Selection of a profile run. */
export interface IProfileRunOptions {
  list?: boolean;
  case?: string[];
  shard: number;
  shards: number;
  timeoutMs: number;
}

/** Preserve the worker's last observations before termination and restart. */
export function interruptedProfile(
  error: unknown,
  started: number,
  stoppedMs: number,
  marker: IProfileStage | undefined,
  checkpoint: IProfileCheckpoint | undefined,
): IProfileResult {
  return {
    status: error instanceof Error && error.cause === "timeout" ? "timeout" : "error",
    elapsedMs: stoppedMs - started,
    timing: null,
    reason: String(error),
    ...(marker && { stoppedIn: marker.stage, stageElapsedMs: stoppedMs - marker.enteredMs }),
    ...(checkpoint && {
      placements: checkpoint.completed,
      lastObserved: { placement: checkpoint.placement, ageMs: stoppedMs - checkpoint.observedMs },
    }),
  };
}

/** Print one JSON line per selected case, even when a previous take blocked. */
export async function runProfile(source: string, values: IProfileRunOptions, print: (line: string) => void): Promise<void> {
  const { shard, shards, timeoutMs: timeout } = values;
  let worker: Worker | undefined;
  async function start(): Promise<IProfileCase[]> {
    worker = new Worker(source, { eval: true });
    return receive<IProfileCase[]>(worker, 120000);
  }
  try {
    const inventory: IProfileCase[] = await start();
    const ids: Set<string> = new Set(inventory.map((item: IProfileCase): string => item.id));
    assert(ids.size > 0 && ids.size === inventory.length, "Empty or duplicate motion inventory");
    for (const id of values.case ?? []) assert(ids.has(id), "Unknown case " + id);
    if (values.list) {
      print(JSON.stringify(inventory));
      return;
    }
    for (const [index, item] of inventory.entries()) {
      if (index % shards !== shard || (values.case && !values.case.includes(item.id))) continue;
      let outcome: IProfileResult;
      if (item.missing) {
        outcome = { status: "missing", timing: null, elapsedMs: 0, reason: item.missing };
      } else {
        if (!worker) assert.deepEqual(await start(), inventory, "Motion inventory changed after restart");
        const started: number = performance.now();
        let marker: IProfileStage | undefined;
        let checkpoint: IProfileCheckpoint | undefined;
        function progress(event: IProfileStage | IProfileCheckpoint): void {
          if ("placement" in event) checkpoint = event;
          else marker = event;
        }
        try {
          const reply: Promise<IProfileResult> = receive<IProfileResult>(worker!, timeout, progress);
          worker!.postMessage(index);
          outcome = await reply;
          if (marker && !outcome.timing) {
            outcome.stoppedIn = marker.stage;
            outcome.stageElapsedMs = performance.now() - marker.enteredMs;
          }
        } catch (error: unknown) {
          outcome = interruptedProfile(error, started, performance.now(), marker, checkpoint);
          await worker!.terminate();
          worker = undefined;
        }
      }
      const row: IProfileRow = {
        index,
        total: inventory.length,
        revision: process.env.GITHUB_SHA ?? "local",
        ...item,
        ...outcome,
      };
      print(JSON.stringify(row));
    }
  } finally {
    await worker?.terminate();
  }
}
