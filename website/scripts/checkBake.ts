// Check the gallery bake's process queue and its retained results.
//
//   pnpm run check
//
// The queue runs real child processes from a fixture program, so a stalled,
// crashed or idle-dead process is exercised as the bake meets it.
import { strict as assert } from "node:assert";
import fs from "node:fs";
import type { Profiler } from "node:inspector/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { serialize } from "node:v8";
import { deflateRawSync } from "node:zlib";

import { SCENE_FPS } from "@automovie/gallery";
import { BakeJobs } from "../src/baked/BakeJobs";
import type { IBakeJob } from "../src/baked/IBakeJob";
import { MotionUsage } from "../src/motions/MotionUsage";
import { bakeCache } from "../src/baked/bakeCache";
import {
  readBakeCheck,
  readBakeResult,
  writeBakeCheck,
  writeBakeResult,
} from "../src/baked/bakeResults";
import { type IBakeRun, runBake } from "../src/baked/bakeSerial";
import { formatBakeProfile, profileBakeTake } from "../src/baked/bakeTakeProfile";
import { checkSceneTakes, sceneChecks } from "@automovie/gallery/checks";

const FIXTURE: string = `
let left = false;
process.on("message", ({ key }) => {
  // A process that finished "leave" dies idle: it exits on its next take
  // before acknowledging it.
  if (left) return process.exit(0);
  const stage = (value) => process.send({ type: "stage", key, stage: value });
  const compute = () => {
    stage("computing");
    if (key === "stalled" || key === "budget")
      return Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);
    if (key === "crash") return process.exit(7);
    const done = () => {
      stage("encoding");
      process.send({
        type: "complete",
        key: key === "foreign" ? "valid" : key,
        heap: process.memoryUsage().heapUsed,
        ...(key === "no-verdict" ? {} : { verdict: key === "refused" ? "scene declined" : null }),
      });
      if (key === "leave") left = true;
    };
    if (key === "slow") setTimeout(done, 50);
    else done();
  };
  if (key === "startup") setTimeout(compute, 1800);
  else compute();
});
`;

/** Both the first process and its replacement must use the parent's emitted program. */
async function checkModules(): Promise<void> {
  const modules: Buffer = deflateRawSync(
    serialize(new Map([[pathToFileURL(__filename).href, FIXTURE]])),
  );
  const accepted: string[] = [];
  const result: IBakeRun = await runBake({
    args: [__filename, "--check-modules"],
    modules,
    jobs: ["leave", "valid"].map((key: string) => ({ key, id: key })),
    startupTimeout: 60_000,
    takeTimeout: 2_000,
    totalTimeout: 120_000,
    accept: ({ key }): "baked" => {
      accepted.push(key);
      return "baked";
    },
    report: (line: string): void => console.log(line),
  });
  assert.deepEqual(result.failures, []);
  assert.deepEqual(accepted, ["leave", "valid"]);
}

/**
 * A bounded gallery queue retires stalled or crashed processes, retains
 * finished results, retries a take its idle process died before acknowledging,
 * and reports work undispatched when the total budget expires.
 *
 * 1. The queue continues after a stall, a foreign completion and a crash.
 *    Each failure retains its last phase. The process that finished "leave" dies idle
 *    before acknowledging the refusal, and the refusal still completes on its
 *    replacement.
 * 2. A total budget expires with one active take and one queued take.
 * 3. Three takes finish in submission order. One starts after its take budget
 *    would already have passed.
 */
async function checkBakeRun(): Promise<void> {
  // The fixture is JavaScript. Loading the launcher's TypeScript hooks in
  // each new process spends the queue budget before that fixture starts.
  const env: NodeJS.ProcessEnv = { ...process.env, NODE_OPTIONS: undefined };
  const output: string[] = [];
  const accepted: string[] = [];
  const { failures }: IBakeRun = await runBake({
    args: ["-e", FIXTURE],
    env,
    jobs: [
      "stalled",
      "slow",
      "foreign",
      "crash",
      "no-verdict",
      "leave",
      "refused",
      "valid",
    ].map((key: string) => ({
      key,
      id: key === "foreign" ? "foreign completion" : key,
    })),
    startupTimeout: 6_000,
    takeTimeout: 2_000,
    totalTimeout: 18_000,
    accept: ({ key }, { verdict }): "baked" | "refused" => {
      if (verdict === undefined)
        throw new Error("The process supplied no verdict");
      accepted.push(key);
      return verdict === null ? "baked" : "refused";
    },
    report: (line: string): void => {
      output.push(line);
    },
  });
  assert.deepEqual(
    accepted,
    ["slow", "leave", "refused", "valid"],
    JSON.stringify({ output, failures }),
  );
  assert.deepEqual(
    failures.map(({ job, type, stage }): string[] => [job.id, type, stage]),
    [
      ["stalled", "timeout", "computing"],
      ["foreign completion", "process-failure", "encoding"],
      ["crash", "process-failure", "computing"],
      ["no-verdict", "process-failure", "encoding"],
    ],
  );
  assert.equal(failures[1]?.job.key, "foreign");
  assert.equal(failures[1]?.message, "unexpected result identity");
  assert.equal(failures[3]?.message, "The process supplied no verdict");
  assert.ok(
    output.some((line: string): boolean => line.includes("refused refused")),
  );
  const mixedSummary: string | undefined = output.at(-1);
  const pids: number[] = output.flatMap((line: string): number[] => {
    const match: RegExpMatchArray | null = line.match(/to process (\d+)/);
    return match === null ? [] : [Number(match[1])];
  });
  assert.equal(new Set(pids).size, 6);
  for (const pid of new Set(pids))
    assert.throws(() => process.kill(pid, 0), { code: "ESRCH" });

  const { failures: budget }: IBakeRun = await runBake({
    args: ["-e", FIXTURE],
    env,
    jobs: ["budget", "queued"].map((key: string) => ({ key, id: key })),
    startupTimeout: 7_000,
    takeTimeout: 7_000,
    totalTimeout: 4_000,
    accept: (): never => assert.fail("a take cannot complete after the budget"),
    report: (line: string): void => {
      output.push(line);
    },
  });
  assert.deepEqual(
    budget.map(({ job, type, stage }): string[] => [job.id, type, stage]),
    [
      ["budget", "timeout", "computing"],
      ["queued", "timeout", "queued"],
    ],
  );
  const budgetSummary: string | undefined = output.at(-1);

  const ordered: string[] = [];
  const { failures: serial }: IBakeRun = await runBake({
    args: ["-e", FIXTURE],
    env,
    jobs: ["startup", "refused", "valid"].map((key: string) => ({
      key,
      id: key,
    })),
    startupTimeout: 6_000,
    takeTimeout: 1_500,
    totalTimeout: 8_000,
    accept: ({ key }): "baked" | "refused" => {
      ordered.push(key);
      return key === "refused" ? "refused" : "baked";
    },
    report: (line: string): void => {
      output.push(line);
    },
  });
  assert.deepEqual(serial, []);
  assert.deepEqual(ordered, ["startup", "refused", "valid"]);
  const consecutive: string[] = output.slice(output.lastIndexOf(budgetSummary!) + 1)
    .filter((line) => line.includes(" to process "));
  assert.equal(consecutive.length, 3);
  assert.equal(new Set(consecutive.map((line) => line.split(" to process ")[1])).size, 1);
  assert.deepEqual([mixedSummary, budgetSummary, output.at(-1)], [
    "  8 of 8 jobs dispatched, 3 process failures, 1 timeout (0 queued, 0 starting, 1 computing, 0 encoding)",
    "  1 of 2 jobs dispatched, 0 process failures, 2 timeouts (1 queued, 0 starting, 1 computing, 0 encoding)",
    "  3 of 3 jobs dispatched, 0 process failures, 0 timeouts (0 queued, 0 starting, 0 computing, 0 encoding)",
  ]);
}

/**
 * A retained gallery result is usable only with its original input identity and
 * intact output bytes.
 *
 * 1. A duplicate staged write is refused. The first take's bytes are still
 *    recovered for the matching key.
 * 2. A different key, a truncated file and a changed byte are unavailable.
 * 3. An authored refusal is recovered with its kind and message.
 * 4. A scene checks' verdict is recovered only for its key, intact, and never read
 *    as a result or a result as a verdict.
 */
function checkBakeResultIdentity(): void {
  const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), "gallery-result-"));
  try {
    const bytes: Buffer = Buffer.from([31, 139, 8, 0, 10, 0, 255]);
    const file: string = path.join(dir, "take.result");
    writeBakeResult(file, "this-input", "take", bytes);
    assert.throws(
      () => writeBakeResult(file, "this-input", "take", Buffer.from([42])),
      { code: "EEXIST" },
    );
    assert.deepEqual(readBakeResult(file, "this-input"), {
      type: "take",
      bytes,
    });
    assert.equal(readBakeResult(file, "other-input"), null);

    const changed: Buffer = fs.readFileSync(file);
    changed[changed.length - 3] ^= 1;
    const flipped: string = path.join(dir, "flipped.result");
    fs.writeFileSync(flipped, changed);
    assert.equal(readBakeResult(flipped, "this-input"), null);

    fs.truncateSync(file, fs.statSync(file).size - 1);
    assert.equal(readBakeResult(file, "this-input"), null);
    assert.equal(
      readBakeResult(path.join(dir, "missing.result"), "this-input"),
      null,
    );

    const refusal: string = path.join(dir, "refusal.result");
    writeBakeResult(
      refusal,
      "this-input",
      "refusal",
      Buffer.from(JSON.stringify({ kind: "range", message: "outside range" })),
    );
    assert.deepEqual(readBakeResult(refusal, "this-input"), {
      type: "refusal",
      kind: "range",
      message: "outside range",
    });

    const passed: string = path.join(dir, "passed.check");
    writeBakeCheck(passed, "this-check", { failure: null });
    assert.deepEqual(readBakeCheck(passed, "this-check"), { failure: null });
    assert.equal(readBakeCheck(passed, "other-check"), null);
    assert.equal(readBakeResult(passed, "this-check"), null);
    assert.equal(readBakeCheck(refusal, "this-input"), null);

    const broke: string = path.join(dir, "broke.check");
    writeBakeCheck(broke, "this-check", { failure: "Farewell: no kiss" });
    assert.deepEqual(readBakeCheck(broke, "this-check"), {
      failure: "Farewell: no kiss",
    });
    fs.truncateSync(broke, fs.statSync(broke).size - 1);
    assert.equal(readBakeCheck(broke, "this-check"), null);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * The bake and the scene checks key a played scene's first take alike, so the
 * scene checks find the verdict of every first take the bake judged.
 *
 * 1. Each scene bake job of a played scene performs the composition the scene
 *    checks play for its first take, so both derive one take key.
 * 2. The verdict key also names the take's place, so two takes of one composition
 *    never share a verdict.
 */
function checkBakeCheckKeys(jobs: readonly IBakeJob[]): void {
  const played: Set<string> = new Set(sceneChecks.PLAYED);
  const scenes: IBakeJob[] = jobs.filter(
    (job: IBakeJob): boolean => job.kind === "scene" && played.has(job.id),
  );
  assert.notEqual(scenes.length, 0);
  for (const job of scenes) {
    const take: checkSceneTakes.ITakeJob = checkSceneTakes.list([job.id])[0]!;
    assert.equal(
      bakeCache.take("sources", job.composition, SCENE_FPS),
      bakeCache.take("sources", checkSceneTakes.compose(take), SCENE_FPS),
      job.id,
    );
  }
  const { composition } = scenes[0]!;
  assert.notEqual(
    bakeCache.take("sources", composition, SCENE_FPS),
    bakeCache.take("sources", composition, SCENE_FPS * 2),
    "a take produced at another frame rate cannot supply a verdict",
  );
  const { seed, ...rest } = composition;
  assert.equal(
    bakeCache.take("sources", { ...rest, seed }, SCENE_FPS),
    bakeCache.take("sources", { seed, ...rest }, SCENE_FPS),
    "canonical take keys are independent of object property insertion order",
  );
  const take: checkSceneTakes.ITakeJob = checkSceneTakes.list([
    scenes[0]!.id,
  ])[0]!;
  assert.notEqual(
    bakeCache.check("take", "checks", take),
    bakeCache.check("take", "checks", { ...take, index: 1 }),
  );
  assert.notEqual(
    bakeCache.check("take", "checks", { ...take, index: 0 }),
    bakeCache.check("take", "checks", { ...take, index: -0 }),
    "canonical check keys distinguish signed zero",
  );
}

/**
 * The bake receives staged trials and shares a take with a paired scene.
 *
 * 1. A floor trial includes its authored destination after the opening stand.
 * 2. The assisted transfer role uses the chair-to-bed scene with its cast.
 * 3. A prop action without an authored trial contributes no solo bake job.
 */
function checkBakeTrials(jobs: readonly IBakeJob[]): void {
  const crabWalk: IBakeJob | undefined = jobs.find(
    (job): boolean => job.kind === "motion" && job.id === "crabWalk",
  );
  assert.deepEqual(crabWalk?.composition.performers[0]?.actions, [
    { name: "stand", params: { hold: MotionUsage.OPENING } },
    { name: "crabWalk", params: { to: { x: 0, y: 0, z: 0.5 }, count: 1, lift: 0.04, lower: 1, cycle: 1.2 } },
  ]);
  const paired: MotionUsage.ITrial | null = MotionUsage.trial(
    "assistedTransferBody",
  );
  assert.equal(paired?.alone, false);
  assert.equal(paired?.scene, "supported-chair-to-bed");
  assert.equal(
    jobs.some((job): boolean => job.kind === "motion" && job.id === "stageProp"),
    false,
  );
}

/** Both callers reach the same leaf, recursively under the first caller. */
function checkBakeProfile(): void {
  function node(id: number, functionName: string, ...children: number[]): Profiler.ProfileNode {
    return {
      id,
      children,
      callFrame: {
        functionName,
        url: "/repo/gallery/scene.ts",
        scriptId: "1",
        lineNumber: 0,
        columnNumber: 0,
      },
    };
  }
  const profile: Profiler.Profile = {
    startTime: 0,
    endTime: 5000,
    nodes: [
      node(1, "(root)", 2, 3),
      node(2, "first", 4),
      node(3, "second", 6),
      node(4, "solve", 5),
      node(5, "solve"),
      node(6, "solve"),
    ],
    samples: [2, 5, 6, 5, 6],
    timeDeltas: [1000, 1000, 1000, 1000, 1000],
  };
  // The oldest sample lies outside the window. The last caller wins the tie.
  assert.equal(
    formatBakeProfile("scene", 4, profile),
    "  profile of scene, last 0.0 s, 4 samples\n" +
      "  self:\n    100.0% solve gallery/scene.ts:1\n" +
      "  inclusive:\n    100.0% solve gallery/scene.ts:1\n" +
      "     50.0% second gallery/scene.ts:1\n" +
      "     50.0% first gallery/scene.ts:1\n",
  );
}

async function main(): Promise<void> {
  if (process.argv[2] === "--check-modules")
    throw new Error("Process reloaded the entry instead of the supplied program");
  await checkModules();
  checkBakeProfile();
  // A busy loop blocks JS timers. V8 must interrupt it and release the
  // sampling session before the next take starts.
  await assert.rejects(
    profileBakeTake("blocked take", 100, () => {
      for (;;) {}
    }),
    { code: "ERR_SCRIPT_EXECUTION_TIMEOUT" },
  );
  assert.equal(await profileBakeTake("next take", 2000, () => "ready"), "ready");
  checkBakeResultIdentity();
  const jobs: IBakeJob[] = BakeJobs.list();
  checkBakeCheckKeys(jobs);
  checkBakeTrials(jobs);
  await checkBakeRun();
  console.log("bake: process queue, retained results and scene verdict keys");
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
