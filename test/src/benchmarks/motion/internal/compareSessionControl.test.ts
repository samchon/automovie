import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionRow } from "../IMotionRow.ts";
import { comparedFields } from "./comparedFields.ts";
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
  const label = "return";
  const value = { z: closedZ };
  closed.record("closed", { label });
  closed.record("closed", { second: 2, side: "left", value });
  const samples = [{ label, hash: digest([value]) }];
  const outputHash = digest(answer);
  return {
    workload: "sessions",
    outcome: "measured",
    input: { scene: "limb" },
    case: "return",
    inputHash: "A",
    outputHash,
    trace: trace.finish(answer, outputHash, {}),
    closed: closed.finish(samples, digest(samples), {}),
    findings: ["a", "a", "b"],
    ...(counted && { work: { "pose.localHit": 1 } }),
  };
}

test("profile parity retains live and closed reads even when output hashes agree", () => {
  const clean = request(false);
  const fields = (row: IMotionRow) => Object.fromEntries(
    [...comparedFields(clean, row)].map((key) => [key, row[key]]),
  );
  assert.deepEqual(fields({ ...request(false), releaseMs: 41 }), fields(clean));
  for (const changed of [request(false, -0), request(false, 0, -0), { ...clean, closed: undefined }]) {
    assert.equal(changed.outputHash, clean.outputHash);
    assert.notDeepEqual(fields(changed), fields(clean));
  }
});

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
    /closed\[1\]\.value\.z/u,
  );
});

test("session accounting rejects the same reordered or repeated replay in both controls", () => {
  const first = { label: "cold", hash: digest([-0, 0]) };
  const second = { label: "return", hash: first.hash };
  const receipts = [first, second];
  const check = (labels: string[], values: number[]) => {
    const closed = sessionTrace();
    for (const label of labels) {
      closed.record("closed", { label });
      for (const [index, value] of values.entries())
        closed.record("closed", { second: 2, side: index === 0 ? "left" : "right", value });
    }
    const replay = closed.finish(receipts, digest(receipts), {});
    return compareSessionControl(
      { ...request(false), closed: replay },
      { ...request(true), closed: replay },
    );
  };
  const labels = ["cold", "return"];
  assert.deepEqual(check(labels, [-0, 0]), []);
  assert.match(check(["return", "cold"], [-0, 0])[0]!, /closed\.answer\[0\] cold expected label/u);
  assert.match(check(["cold", "cold"], [-0, 0])[0]!, /closed\.answer\[1\] return expected label/u);
  assert.match(check([...labels, "return"], [-0, 0])[0]!, /unexpected replay at closed\[6\]/u);
  assert.match(check(labels, [0, -0])[0]!, /cold closed sample digest differs/u);
  assert.match(check(labels, [-0, 0, 0])[0]!, /cold closed sample digest differs/u);
  assert.match(check(labels, [])[0]!, /cold missing closed samples/u);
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
