import assert from "node:assert/strict";
import { test } from "vitest";

import { summarizeProfile } from "./summarizeProfile.ts";

function capture(...cases: string[]) {
  const run = { revision: "commit", run: "attempt", cases };
  const files = new Map<string, string>();
  function write(name: string, path: string, ...rows: object[]) {
    files.set(name + "/" + path, rows.map((row) => JSON.stringify(row)).join("\n"));
  }
  for (const name of cases) {
    write(name, "run.json", { ...run, case: name, started: 12 });
    write(name, "completion.json", { wallMs: 300, exit: 0 });
  }
  return { write, files, report: () => summarizeProfile(run, (file) => files.get(file)) };
}

function phase(phase: string, ms: number) {
  return { phase, atUs: ms * 1000, cpuUs: { user: ms * 500, system: 0 },
    heapBytes: 0, externalBytes: 0, maxRssKiB: 1024 };
}

test("motion profile keeps stance measurements separate from mismatches and excess work after exit 1", () => {
  const { write, report } = capture("audit-2", "audit-2-fresh");
  for (const fresh of [false, true]) {
    const name = fresh ? "audit-2-fresh" : "audit-2";
    const prefix = fresh ? "fresh." : "";
    const outputs = Object.fromEntries(["original", "distance", "mark", "insert", "reverse"]
      .map((key) => [prefix + key, fresh && key === "reverse" ? "different" : key]));
    const parity = [prefix + "reverse person-1 touch5 patch", prefix + "reverse changed person-1",
      "undo walk.opaqueRevisit 18", prefix + "reverse failed"];
    write(name, "completion.json", { wallMs: 300, exit: 1 });
    write(name, "phases.jsonl", phase(prefix + "reverse.compile", 50), phase(prefix + "reverse.reader", 150),
      phase(prefix + "reverse.read", 153), phase("closed", 200));
    write(name, "observations.jsonl",
      { phase: "declare.observed", value: { seed: 307, count: 2, sessions: fresh ? "fresh" : "retained", inputHash: "same" } },
      { phase: prefix + "reverse.compile.observed", value: { findings: {
        errors: [{ kind: "missed", path: "$.bodies[1]", reason: "friction limit" }], warnings: [],
      }, calls: {}, work: { "walk.poseSearch.person-1": 40 } } },
      { phase: prefix + "reverse.read.observed", value: {
        calls: {}, work: {}, hash: outputs[prefix + "reverse"], components: { poses: fresh ? "b" : "a", report: "r" },
        misses: ["person-1 touch5 patch"], metrics: [{ id: "person-1", finish: 0.02,
          rootJump: 0, maxKneeRate: 30, contacts: [{ name: "touch5", part: "leftSole", slip: 0.021,
            gap: 0.0001, penetration: 0.002, originGap: 0, wrongSide: 0, tilt: 0 }] }],
      } },
      { phase: "complete.observed", value: { outputs, parity } });
  }
  const { summary, failures } = report();
  assert.match(summary, /reverse\.compile .*100 .*50/u);
  assert.match(summary, /reverse\.reader .*3 .*1\.5/u);
  assert.match(summary, /friction limit/u);
  assert.match(summary, /walk\.poseSearch\.person-1.*40/u);
  assert.match(summary, /person-1.*touch5.*0\.021/u);
  assert.match(summary, /Pose.*reverse changed person-1/u);
  assert.match(summary, /Work.*undo walk\.opaqueRevisit 18/u);
  assert.match(summary, /reverse differs from fresh.*poses/u);
  assert(failures.includes("audit-2 exit 1"));
  assert(failures.includes("audit-2-fresh audit discrepancies"));
  assert(failures.includes("reverse differs from fresh"));
  assert(!failures.some((issue) => issue.includes("missing audit output")));
});

test("motion profile distinguishes a timeout, an interrupted record and a missing or mismatched case", () => {
  const { files, write, report } = capture("audit-1", "wall-1", "people-1", "human-first");
  files.delete("audit-1/completion.json");
  write("audit-1", "interruption.json", { elapsedMs: 1500100, limitMs: 1500000 });
  write("audit-1", "phases.jsonl", phase("declare", 0), phase("original.compile", 10));
  write("audit-1", "observations.jsonl", ...[1, 2].map((n) => ({
    phase: "original.compile.partial.observed",
    value: { ...phase("checkpoint", 10 + n * 10000), calls: { solve: n * 8 }, stack: "at solve" },
  })));
  files.set("audit-1/observations.jsonl", files.get("audit-1/observations.jsonl") + "\n{");
  files.delete("wall-1/run.json");
  write("people-1", "run.json", { revision: "other", case: "people-1", run: "attempt" });
  files.delete("human-first/completion.json");
  const { summary, failures } = report();
  assert.match(summary, /original\.compile incomplete.*20000 ms wall.*10000 ms process CPU/u);
  assert.match(summary, /solve.*16.*\+8/u);
  assert.match(summary, /at solve/u);
  for (const reason of ["audit-1 timeout", "incomplete record in observations.jsonl", "wall-1 missing",
    "people-1 missing or mismatched run metadata", "human-first interrupted", "audit-1 has no final audit"])
    assert(failures.some((issue) => issue.includes(reason)), reason);
  assert(!summary.includes("Target of"));
});

test("motion profile retains partial CPU slices and wall phases without a final cast", () => {
  const { write, report } = capture("people-1", "wall-1");
  for (const name of ["people-1", "wall-1"]) {
    write(name, "phases.jsonl", phase("firstPrepare.compile", 0), phase("firstPrepare.reader", 123));
    write(name, "result.jsonl", { stage: "error", message: "reader failed" });
  }
  write("people-1", "cpu-slices.jsonl", ...[1, 2].map((ms) => ({
    phase: "firstPrepare.compile", members: { physics: ms }, operations: { engine: ms }, passes: { support: ms },
  })));
  const { summary, failures } = report();
  assert.match(summary, /firstPrepare\.compile.*support.*3/u);
  assert.match(summary, /reader failed/u);
  assert.equal(summary.match(/firstPrepare\.compile .*123 /gu)?.length, 2);
  assert(failures.includes("wall-1 has no matching measured cast"));
  assert(failures.includes("people-1 has no matching measured cast"));
});

test("motion profile compares every sampled digest against the measured baseline independently of phase logs", () => {
  const { write, report } = capture("people-2", "wall-2");
  const timing = { wallMs: 43, compileMs: 40, readerMs: 2 };
  const load = { stage: "module-load", seed: 307, cpu: "cpu", threads: 2, node: "node" };
  const cast = {
    stage: "row", workload: "cast", outcome: "measured", input: { subjects: "person", count: "2" },
    firstPrepare: timing, repeatPrepare: timing, edit: timing, revert: timing,
    sample: { frames: 172, p50Ms: 0.1, p95Ms: 0.3 }, verify: { wallMs: 23 },
    inputHash: "i", outputHash: "o", editHash: "e", findingsHash: "f",
  };
  write("wall-2", "result.jsonl", load, cast);
  write("people-2", "result.jsonl", load, cast);
  write("people-2", "phases.jsonl", phase("firstPrepare.compile", 0), phase("closed", 43));
  write("people-2", "cpu-slices.jsonl", {
    phase: "firstPrepare.compile", members: { engine: 35 }, operations: { engine: 35 }, passes: { solving: 35 },
  });
  assert.deepEqual(report().failures, []);
  assert.match(report().summary, /\| 2 \| edit \| 43 \| 40 \| 2 \|/u);
  write("people-2", "result.jsonl", load, { ...cast, editHash: "E", findingsHash: "F" });
  assert.deepEqual(report().failures, ["wall-2 editHash differs from the sampled run", "wall-2 findingsHash differs from the sampled run"]);
});

test("motion profile does not report a thrown phase as completed during teardown", () => {
  const { write, report } = capture("audit-1");
  write("audit-1", "completion.json", { wallMs: 30, exit: 1 });
  write("audit-1", "phases.jsonl", phase("original.read", 1), phase("closed", 25));
  write("audit-1", "observations.jsonl", { phase: "original.read.partial.observed",
    value: { ...phase("checkpoint", 20), calls: { sweepFrames: 240 }, stack: "at read" } });
  write("audit-1", "result.jsonl", { stage: "error", message: "unexpected frame" });
  const { failures, summary } = report();
  assert.match(summary, /original\.read incomplete.*19 ms wall/u);
  assert.match(summary, /unexpected frame/u);
  assert.match(summary, /sweepFrames.*240/u);
  assert(failures.includes("audit-1 has no final audit"));
});
