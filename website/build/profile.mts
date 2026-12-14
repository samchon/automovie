import { build, type BuildResult } from "esbuild";
import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { Worker } from "node:worker_threads";

import type { IProfileCase, IProfileResult, IProfileRow, IProfileStage } from "./profileTypes.mjs";

/** A deadline applies to one running take. Queued takes have no clock. */
function receive<T extends object>(worker: Worker, deadlineMs: number, enter?: (stage: IProfileStage) => void): Promise<T> {
  return new Promise<T>((resolve, reject): void => {
    function clear(): void {
      clearTimeout(timer);
      worker.off("message", message);
      worker.off("error", failure);
      worker.off("exit", exit);
    }
    function message(value: T | IProfileStage): void {
      if ("stage" in value) {
        enter?.(value);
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

/** Emit one JSON line per selected case, even when a previous take blocked. */
async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      list: { type: "boolean" },
      case: { type: "string", multiple: true },
      shard: { type: "string", default: "0" },
      shards: { type: "string", default: "1" },
      "timeout-ms": { type: "string", default: "120000" },
    },
  });
  const shard: number = Number(values.shard);
  const shards: number = Number(values.shards);
  const timeout: number = Number(values["timeout-ms"]);
  assert(Number.isInteger(shard) && Number.isInteger(shards) && shard >= 0 && shard < shards);
  assert(Number.isInteger(timeout) && timeout > 0 && timeout <= 2147483647);
  const result: BuildResult = await build({
    entryPoints: [join(dirname(process.argv[1]!), "profileWorker.ts")],
    bundle: true,
    write: false,
    format: "cjs",
    platform: "node",
    target: "node22",
  });
  const source: string = result.outputFiles![0]!.text;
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
      console.log(JSON.stringify(inventory));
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
        function enter(stage: IProfileStage): void {
          marker = stage;
        }
        try {
          const reply: Promise<IProfileResult> = receive<IProfileResult>(worker!, timeout, enter);
          worker!.postMessage(index);
          outcome = await reply;
          if (marker && !outcome.timing) {
            outcome.stoppedIn = marker.stage;
            outcome.stageElapsedMs = performance.now() - marker.enteredMs;
          }
        } catch (error: unknown) {
          outcome = {
            status: error instanceof Error && error.cause === "timeout" ? "timeout" : "error",
            elapsedMs: performance.now() - started,
            timing: null,
            reason: String(error),
            ...(marker && { stoppedIn: marker.stage, stageElapsedMs: performance.now() - marker.enteredMs }),
          };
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
      console.log(JSON.stringify(row));
    }
  } finally {
    await worker?.terminate();
  }
}

main().catch((error: unknown): void => {
  console.error(String(error));
  process.exitCode = 1;
});
