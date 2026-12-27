import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionRow } from "../IMotionRow.ts";
import { compareSessionControl } from "./compareSessionControl.ts";
import { digest } from "./digest.ts";
import { sessionTrace } from "./sessionTrace.ts";

function request(counted: boolean, z = 0, closedZ = 0): IMotionRow {
  const trace = sessionTrace();
  const answer = { ok: true };
  trace.record("input", { id: "target" });
  if (counted) trace.record("pose-local", { ordinal: 4 });
  trace.record("reader", { second: 2, side: "left", value: { z } });
  const closed = sessionTrace();
  closed.record("closed", { second: 2, side: "left", value: { z: closedZ } });
  const outputHash = digest(answer);
  return {
    workload: "sessions",
    outcome: "measured",
    input: { scene: "limb" },
    case: "return",
    inputHash: "A",
    outputHash,
    trace: trace.finish(answer, outputHash, {}),
    closed: closed.finish(answer, outputHash, {}),
    findings: ["a", "a", "b"],
    ...(counted && { work: { "pose.localHit": 1 } }),
  };
}

test("session accounting compares public output despite different internal probe events", () => {
  const reference = request(false);
  const counted = request(true);
  assert.deepEqual(compareSessionControl(reference, counted), []);
  assert.match(compareSessionControl(reference, reference).join(" "), /counted result/u);
  assert.match(compareSessionControl(counted, counted).join(" "), /clean control/u);
  assert.match(
    compareSessionControl(reference, { ...counted, input: { scene: "other" } }).join(" "),
    /different session requests/u,
  );
});

test("session accounting identifies the first changed read before a changed hash", () => {
  const faults = compareSessionControl(request(false), {
    ...request(true, -0),
    outputHash: "different",
    findings: ["a", "b", "a"],
  });
  assert.match(faults[0]!, /reader\[0\]\.value\.z/u);
  assert.ok(faults.includes("outputHash differs"));
  assert.ok(faults.includes("ordered findings differ"));
  assert.match(
    compareSessionControl(request(false), request(true, 0, -0)).join(" "),
    /closed\[0\]\.value\.z/u,
  );
});

test("session accounting rejects a one-sided hash and an absent observation on both sides", () => {
  const clean = request(false);
  const counted = request(true);
  for (const [before, after] of [
    [{ ...clean, readerHash: "x" }, counted],
    [clean, { ...counted, readerHash: "x" }],
  ] as const)
    assert.ok(compareSessionControl(before, after).includes("missing readerHash"));
  assert.deepEqual(compareSessionControl(
    { ...clean, trace: undefined },
    { ...counted, trace: undefined },
  ), [
    "clean session has no witness",
    "counted session has no witness",
    "missing session witnesses on both versions",
  ]);
  assert.deepEqual(compareSessionControl(
    { ...clean, releaseMs: 1, closed: undefined },
    { ...counted, releaseMs: 1, closed: undefined },
  ), ["clean session has no closed witness", "counted session has no closed witness"]);
  assert.deepEqual(compareSessionControl(
    { ...clean, storeState: "cold" },
    { ...counted, storeState: "shared" },
  ), ["different session requests"]);
  assert.match(
    compareSessionControl(clean, { ...counted, outcome: "refused" }).join(" "),
    /missing measured/u,
  );
});
