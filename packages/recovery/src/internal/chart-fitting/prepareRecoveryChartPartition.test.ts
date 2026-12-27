import assert from "node:assert/strict";
import { test } from "vitest";

import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { prepareRecoveryChartPartition } from "./prepareRecoveryChartPartition";

test("rolls back a failed propagation without losing a previously committed boundary", (): void => {
  const state = requireRecoveryValue(prepareRecoveryChartPartition({
    maxLeaves: 4,
    leaves: [
      { id: "east", root: "root", level: 1, bounds: [0.5, 1, 0, 1] },
      { id: "west", root: "root", level: 1, bounds: [0, 0.5, 0, 1] },
    ],
  }));
  const quarter = { leaf: "east", axis: 1, parameter: 0.25 } as const;
  assert.deepEqual(requireRecoveryValue(state.close(quarter)), [{ ...quarter, reason: "requested" }]);
  state.commit();
  const snapshot = [...state.leaves.keys()].sort();
  const refusal = state.close({ leaf: "west", axis: 1, parameter: 0.5 });
  assert.ok(!refusal.success);
  assert.equal(refusal.errors[0]!.path, "$input.maxLeaves");
  state.rollback();
  assert.deepEqual([...state.leaves.keys()].sort(), snapshot);
  const aligned = { ...quarter, leaf: "west" };
  assert.deepEqual(requireRecoveryValue(state.close(aligned)), [{ ...aligned, reason: "requested" }]);
  assert.deepEqual(state.leaves.get("west.1")!.bounds, [0, 0.5, 0.25, 1]);
});
