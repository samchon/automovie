import assert from "node:assert/strict";
import { test } from "vitest";

import { reconcile, revision, runId, runNumber, schedule, select, summary, waves } from "./waves";

test("interleaves the later waves without changing membership or the order of a retry", () => {
  // The least common multiple of the shard counts is 42.
  for (let run = 1; run <= 42; ++run) {
    const tasks = schedule(run);
    assert.deepEqual(schedule(run), tasks);
    assert.deepEqual(schedule(run + 42), tasks);
    assert.deepEqual(tasks.map(({ wave }) => wave), [
      5, 32, 100, 166, 32, 100, 166, 32, 100, 166, 100, 166, 100, 166, 100, 166, 100,
    ]);
    const ids = tasks.flatMap(({ wave, index, count }) => select(wave, index + "/" + count));
    assert.equal(ids.length, 166);
    assert.deepEqual(new Set(ids), new Set(select(166)));
    for (const [wave, count] of waves)
      assert.equal(tasks.find((task) => task.wave === wave)!.index, (run - 1) % count + 1);
  }
  assert.throws(() => schedule(0));
  assert.throws(() => schedule(1.5));
});

test("partitions each incremental review wave once", () => {
  const seen: string[] = [];
  for (const [wave, count] of waves) {
    for (let index = 1; index <= count; ++index) seen.push(...select(wave, index + "/" + count));
    assert.deepEqual([...seen].sort(), select(wave).sort());
    assert.equal(new Set(seen).size, wave);
  }
  assert.throws(() => select(5, "0/1"));
  assert.throws(() => select(100, "1/6"));
});

test("rejects missing, reordered or repeated evidence and keeps a failed case on a duplicate start", () => {
  const ids = select(5, "1/1");
  const name = "wave-5-1.jsonl";
  const task = { mode: "playback", wave: 5, shard: "1/1" };
  const first = {
    phase: "selection", ...task, ids, runId, revision, attempt: 1, runNumber,
    schedule: schedule(runNumber),
  };
  const rows = (id: string) => [
    { phase: "starting", id }, { phase: "compiled", id }, { phase: "bound", id },
    { phase: "seek", id }, { phase: "playing native frames", id }, { phase: "placed", id, count: 3 },
    { phase: "loads", id }, { phase: "replayed", id }, { phase: "closed", id },
    { phase: "complete", result: { state: "passed" } },
    { phase: "case", id, state: "passed", code: 0, timedOut: false, lastPhase: "complete" },
  ];
  const end = {
    phase: "summary", ...task, selected: ids.length, passed: true,
    playback: summary(ids, new Map(ids.map((id) => [id, "passed"] as const))),
  };
  const file = (...lines: object[]) => ({ name, text: lines.map((line) => JSON.stringify(line)).join("\n") });
  const evidence = ids.flatMap(rows);
  const full = file(first, ...evidence, end);
  const newer = { ...first, attempt: 2 };
  assert.ok(reconcile(5, [full]).success);
  assert.ok(reconcile(5, [full, file(newer, ...evidence, end)]).success);
  const id = ids[0]!;
  for (const input of [
    [], [full, full], [file(first, first, ...evidence, end)],
    [file(first, end, ...evidence)], [file(first, ...evidence, end, end)],
    [file(first, ...rows(id), ...evidence, end)],
    [file(first, ...evidence.filter((row) => row.phase !== "seek"), end)],
    [file(first, ...evidence, { ...end, passed: false })],
    [file({ ...first, wave: 32 }, ...evidence, end)],
    [file({ ...first, runNumber: runNumber + 1 }, ...evidence, end)],
    [file({ ...first, schedule: schedule(runNumber + 1) }, ...evidence, end)],
    [file({ ...first, revision: revision + "-other" }, ...evidence, end)],
  ]) assert.equal(reconcile(5, input).success, false);
  const interrupted = reconcile(5, [full, file(newer, { phase: "starting", id })]);
  assert.deepEqual(interrupted.cumulative[0]!.blocked, [id]);
  assert.deepEqual(interrupted.cumulative[0]!.unexecuted, ids.slice(1));
  const retry = file(newer, { phase: "starting", id }, { phase: "case", id, state: "failed" }, ...evidence, end);
  assert.deepEqual(reconcile(5, [full, retry]).cumulative[0]!.failed, [id]);
});
