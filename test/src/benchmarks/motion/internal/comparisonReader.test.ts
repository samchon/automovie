import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { InputFailure } from "./InputFailure.ts";
import { compareRows } from "./compareRows.ts";
import { comparisonReader } from "./comparisonReader.ts";
import { digest } from "./digest.ts";
import { runInput } from "./runInput.ts";
import { sessionTrace } from "./sessionTrace.ts";
import { sessions } from "./sessions.ts";

test("judging saved sessions never loads a third bundle and module comparisons share their candidate reader", async () => {
  let loads = 0;
  const reader: IMotionWorkload.IRead = () => assert.fail("No modules requested");
  const load = async () => {
    ++loads;
    return reader;
  };
  const saved = await comparisonReader(sessions, undefined, load);
  const input = { scene: "limb" };
  const answer = { values: [1, 2] };
  const capture = sessionTrace();
  capture.record("input", input);
  const row = {
    workload: "sessions", input, case: "cold", outcome: "measured",
    timing: { wallMs: 1, cpuMs: 1 }, inputHash: digest(input), outputHash: digest(answer),
  } as const;
  const cold = { ...row, trace: capture.finish(answer, row.outputHash, {}) };
  assert.deepEqual(compareRows(sessions, [cold], [cold], saved ?? reader), { status: "equal", faults: [] });
  const result = compareRows(sessions, [cold], [{ ...cold, outputHash: "other" }], saved ?? reader);
  assert.equal(result.status, "fault");
  assert.deepEqual(result.faults, ["outputHash differs"]);
  assert.deepEqual(compareRows(sessions, [row], [row], saved ?? reader), {
    status: "fault",
    faults: ["missing session witnesses on both versions", "a measured row has no trace"],
  });
  assert.equal(saved, undefined);
  assert.equal(await comparisonReader({}, undefined, load), undefined);
  assert.equal(loads, 0);
  const measured = { compare: () => [] };
  const opened = await comparisonReader(measured, undefined, load);
  assert.equal(opened, reader);
  assert.equal(await comparisonReader(sessions, opened, load), undefined);
  assert.equal(await comparisonReader(measured, opened, load), reader);
  assert.equal(loads, 1);
});

test("a stalled request keeps its last progress marker, original error and outstanding cases without partial results", async () => {
  const cause = new Error("aborted");
  const events: string[] = [];
  const workload: IMotionWorkload = {
    name: "sessions", inputs: [{ scene: ["wait"] }],
    load: () => undefined, required: () => [],
    async run(_, { progress, enter, report }) {
      progress?.("fixture");
      enter?.("cold");
      progress?.("request", "cold");
      progress?.("answered", "cold");
      report({ case: "cold", outcome: "measured", inputHash: "input" });
      enter?.("repeat");
      progress?.("request", "repeat");
      throw cause;
    },
  };
  const plan = { input: { scene: "wait" }, labels: ["cold", "repeat", "undo", "missing", "return"] };
  await assert.rejects(runInput(workload, undefined, plan, 1, [], () => assert.fail(), () => assert.fail(),
    (phase, label) => events.push(label ? phase + "/" + label : phase)), (
      error: unknown,
    ) => {
    assert.ok(error instanceof InputFailure);
    assert.equal(error.cause, cause);
    assert.equal(error.progress.phase, "request");
    assert.equal(error.progress.case, "repeat");
    assert.deepEqual(error.progress.reached, ["cold", "repeat"]);
    assert.deepEqual(error.progress.reported, ["cold"]);
    assert.deepEqual(error.progress.unreached, ["undo", "missing", "return"]);
    return true;
  });
  assert.deepEqual(events, ["fixture", "request/cold", "answered/cold", "request/repeat"]);
});
