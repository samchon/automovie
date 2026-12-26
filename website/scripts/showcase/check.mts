// Run after build:prebundle from the website directory.
// node scripts/showcase/check.mts --wave=166 --mode=metadata
// node scripts/showcase/check.mts --wave=5 --mode=playback --include=emote-cheer-triumph
import { build } from "esbuild";
import path from "node:path";
import { parseArgs } from "node:util";
import { Worker } from "node:worker_threads";

import { workspaceBundles } from "../../src/workspace/workspaceBundles.ts";
import { files, reconcile, revision, runId, runNumber, schedule, select, type State, summary, waves } from "./waves.ts";
import { manifest } from "../../src/showcase/catalog/manifest.ts";

const COMPUTE_LIMIT = 180_000;

interface IResult {
  readonly state: "passed" | "failed";
  readonly reason?: string;
}

interface ITask {
  readonly mode: "metadata" | "playback";
  readonly ids: readonly string[];
}

/** Each case owns its bundle instance and compiler. A hang leaves subsequent cases runnable. */
function run(source: string, task: ITask): Promise<State> {
  const started = performance.now();
  return new Promise((resolve) => {
    const worker = new Worker(source, { eval: true, workerData: task, execArgv: [] });
    let outcome: IResult | undefined;
    let phase = "startup";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      void worker.terminate();
    }, COMPUTE_LIMIT);
    worker.on("message", (message: { phase: string; result?: IResult }) => {
      phase = message.phase;
      if (message.result) outcome = message.result;
      console.log(JSON.stringify(message));
    });
    worker.on("error", (error: Error) => {
      outcome = { state: "failed", reason: error.message };
    });
    worker.on("exit", (code) => {
      clearTimeout(timer);
      const state: State = timedOut || !outcome ? "blocked" :
        code === 0 && outcome.state === "passed" ? "passed" : "failed";
      console.log(JSON.stringify({
        phase: task.mode === "metadata" ? "metadata" : "case",
        id: task.mode === "playback" ? task.ids[0] : undefined,
        lastPhase: phase, code, timedOut, elapsedMs: performance.now() - started,
        state, reason: outcome?.reason, visual: "unverified",
      }));
      resolve(state);
    });
  });
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      wave: { type: "string" }, mode: { type: "string" }, include: { type: "string" },
      shard: { type: "string" }, directory: { type: "string" },
    },
  });
  const wave = Number(values.wave);
  const { mode, shard } = values;
  if (!waves.has(wave)) throw new Error("Choose --wave=5|32|100|166.");
  if (mode === "matrix") {
    if (wave !== 166 || shard || values.include || values.directory)
      throw new Error("Use --wave=166 --mode=matrix for the complete playback schedule.");
    console.log(JSON.stringify(schedule(runNumber)));
    return;
  }
  if (mode === "reconcile") {
    if (!values.directory || shard || values.include)
      throw new Error("Use --directory with a cumulative reconciliation.");
    const result = reconcile(wave, files(values.directory));
    console.log(JSON.stringify({ wave, mode, ...result, visual: "unverified" }));
    if (!result.success) process.exitCode = 1;
    return;
  }
  if (mode !== "metadata" && mode !== "playback")
    throw new Error("Choose --mode=matrix|metadata|playback|reconcile.");
  if (shard && values.include) throw new Error("A shard cannot include additional studies.");
  const ids = new Set(select(wave, shard));
  for (const id of values.include?.split(",") ?? []) {
    if (!manifest.some((entry) => entry.id === id)) throw new Error("Unknown scene " + id);
    ids.add(id);
  }
  console.log(JSON.stringify({
    phase: "selection", wave, mode, shard, ids: [...ids], runId, revision, runNumber,
    schedule: schedule(runNumber),
    attempt: Number(process.env.GITHUB_RUN_ATTEMPT ?? "1"),
  }));
  const root = process.cwd();
  const bundle = await build({
    entryPoints: [path.join(root, "scripts/showcase/probe.ts")],
    alias: Object.fromEntries(workspaceBundles(root).map(({ specifier, file }) =>
      [specifier, path.join(root, ".next-workspace", file)],
    )),
    bundle: true, format: "cjs", platform: "node", target: "node22", write: false,
  });
  const source = bundle.outputFiles[0]!.text;
  const results = new Map<string, State>();
  let passed = true;
  if (mode === "metadata") {
    passed = await run(source, { mode, ids: [...ids] }) === "passed";
  } else {
    for (const id of ids) {
      console.log(JSON.stringify({ phase: "starting", id }));
      const state = await run(source, { mode, ids: [id] });
      results.set(id, state);
      if (state !== "passed") passed = false;
    }
  }
  console.log(JSON.stringify({
    phase: "summary", wave, mode, shard, selected: ids.size,
    playback: summary([...ids], results), passed, visual: "unverified",
  }));
  if (!passed) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
