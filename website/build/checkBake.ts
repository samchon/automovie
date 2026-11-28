// Check the gallery bake's worker queue and its retained results.
//
//   pnpm run check
//
// The queue runs real child processes from a fixture program, so a stalled,
// crashed or idle-dead worker is exercised as the bake meets it.
import { strict as assert } from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { readBakeResult, writeBakeResult } from "./bakeResults";
import { type IBakeWorkerFailure, runBakeWorkers } from "./bakeWorkerPool";

const FIXTURE: string = `
let left = false;
process.on("message", ({ key }) => {
  // A worker that finished "leave" dies idle: it exits on its next take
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
      process.send({ type: "complete", key });
      if (key === "leave") left = true;
    };
    if (key === "slow") setTimeout(done, 50);
    else done();
  };
  if (key === "startup") setTimeout(compute, 1800);
  else compute();
});
`;

/**
 * A bounded gallery queue retires stalled or crashed processes, retains
 * finished results, retries a take its idle worker died before acknowledging,
 * and reports work undispatched when the total budget expires.
 *
 * 1. A stalled take and a crashed take share one lane with successful slow and
 *    fast takes and an authored refusal. The worker that finished "leave" dies
 *    idle when the refusal is assigned, and the refusal still completes.
 * 2. A total budget expires with one active take and one queued take.
 * 3. Three independent takes finish in parallel. One starts after its take budget
 *    would already have passed.
 */
async function checkBakeWorkers(): Promise<void> {
  const output: string[] = [];
  const accepted: string[] = [];
  const failures: IBakeWorkerFailure[] = await runBakeWorkers({
    args: ["-e", FIXTURE],
    jobs: ["stalled", "slow", "crash", "leave", "refused", "valid"].map(
      (key: string) => ({ key, id: key }),
    ),
    parallel: 1,
    startupTimeout: 6_000,
    takeTimeout: 2_000,
    totalTimeout: 18_000,
    accept: ({ key }): "baked" | "refused" => {
      accepted.push(key);
      return key === "refused" ? "refused" : "baked";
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
      ["crash", "worker-failure", "computing"],
    ],
  );
  assert.ok(
    output.some((line: string): boolean => line.includes("refused refused")),
  );
  const pids: number[] = output.flatMap((line: string): number[] => {
    const match: RegExpMatchArray | null = line.match(/to worker (\d+)/);
    return match === null ? [] : [Number(match[1])];
  });
  assert.equal(new Set(pids).size, 4);
  for (const pid of new Set(pids))
    assert.throws(() => process.kill(pid, 0), { code: "ESRCH" });

  const budget: IBakeWorkerFailure[] = await runBakeWorkers({
    args: ["-e", FIXTURE],
    jobs: ["budget", "queued"].map((key: string) => ({ key, id: key })),
    parallel: 1,
    startupTimeout: 7_000,
    takeTimeout: 7_000,
    totalTimeout: 4_000,
    accept: (): never => assert.fail("a take cannot complete after the budget"),
    report: (): void => {},
  });
  assert.deepEqual(
    budget.map(({ job, type, stage }): string[] => [job.id, type, stage]),
    [
      ["budget", "timeout", "computing"],
      ["queued", "timeout", "queued"],
    ],
  );

  const parallelAccepted: string[] = [];
  const parallel: IBakeWorkerFailure[] = await runBakeWorkers({
    args: ["-e", FIXTURE],
    jobs: ["startup", "refused", "valid"].map((key: string) => ({
      key,
      id: key,
    })),
    parallel: 3,
    startupTimeout: 6_000,
    takeTimeout: 1_500,
    totalTimeout: 8_000,
    accept: ({ key }): "baked" | "refused" => {
      parallelAccepted.push(key);
      return key === "refused" ? "refused" : "baked";
    },
    report: (): void => {},
  });
  assert.deepEqual(parallel, []);
  assert.deepEqual(
    parallelAccepted.sort((a: string, b: string): number =>
      a < b ? -1 : a > b ? 1 : 0,
    ),
    ["refused", "startup", "valid"],
  );
}

/**
 * A retained gallery result is usable only with its original input identity and
 * intact output bytes.
 *
 * 1. A written take's bytes are recovered for the matching key.
 * 2. A different key, a truncated file and a changed byte are unavailable.
 * 3. An authored refusal is recovered with its message.
 */
function checkBakeResultIdentity(): void {
  const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), "gallery-result-"));
  try {
    const bytes: Buffer = Buffer.from([31, 139, 8, 0, 10, 0, 255]);
    const file: string = path.join(dir, "take.result");
    writeBakeResult(file, "this-input", "take", bytes);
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
      message: "outside range",
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function main(): Promise<void> {
  checkBakeResultIdentity();
  await checkBakeWorkers();
  console.log("bake: worker queue and retained results");
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
