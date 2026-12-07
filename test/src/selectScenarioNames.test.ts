import assert from "node:assert/strict";
import { test } from "vitest";
import { selectScenarioNames } from "./selectScenarioNames";

const names = [
  "test_pose_slow.ts",
  "test_rest.ts",
  "test_pose_fast.ts",
  "test_pose_fast.ts",
];

void test("keeps discovery order, intersects exclusions, and emits one id per basename", () => {
  assert.deepEqual(
    [...selectScenarioNames({ include: [], exclude: [] }, names)],
    ["test_pose_slow.ts", "test_rest.ts", "test_pose_fast.ts"],
  );
  assert.deepEqual(
    [...selectScenarioNames({ include: [], exclude: ["slow"] }, names)],
    ["test_rest.ts", "test_pose_fast.ts"],
  );
  assert.deepEqual(
    [...selectScenarioNames({ include: ["pose"], exclude: ["slow"] }, names)],
    ["test_pose_fast.ts"],
  );
});

void test("applies the default candidates when only exclusions were requested", () => {
  const defaultCandidate = (name: string): boolean => name.includes("fast");
  assert.deepEqual(
    [...selectScenarioNames({ include: [], exclude: ["rest"] }, names, defaultCandidate)],
    ["test_pose_fast.ts"],
  );
  assert.deepEqual(
    [...selectScenarioNames({ include: ["rest"], exclude: [] }, names, defaultCandidate)],
    ["test_rest.ts"],
  );
  // The default candidates narrow the pool before the shard splits it.
  assert.deepEqual(
    [...selectScenarioNames({ include: [], exclude: ["rest"], shard: { index: 0, count: 2 } }, names, defaultCandidate)],
    ["test_pose_fast.ts"],
  );
  assert.deepEqual(
    [...selectScenarioNames({ include: [], exclude: ["rest"], shard: { index: 1, count: 2 } }, names, defaultCandidate)],
    [],
  );
});

void test("rejects each unmatched term and an empty include/exclude intersection", () => {
  assert.throws(
    () =>
      selectScenarioNames({ include: ["pose", "missing"], exclude: [] }, names),
    /--include term "missing" matched no scenario/,
  );
  assert.throws(
    () =>
      selectScenarioNames({ include: [], exclude: ["slow", "missing"] }, names),
    /--exclude term "missing" matched no scenario/,
  );
  assert.throws(
    () => selectScenarioNames({ include: ["rest"], exclude: ["rest"] }, names),
    /selection matched nothing/,
  );
});

void test("assigns shuffled names to a stable partition after filtering", () => {
  const input = ["f.ts", "c.ts", "a.ts", "g.ts", "e.ts", "b.ts", "d.ts"];
  const slices = [0, 1, 2].map((index) => [
    ...selectScenarioNames({ include: [], exclude: ["f.ts"], shard: { index, count: 3 } }, input),
  ]);
  assert.deepEqual(slices, [
    ["a.ts", "d.ts"],
    ["b.ts", "e.ts"],
    ["c.ts", "g.ts"],
  ]);
  assert.deepEqual(
    [
      ...selectScenarioNames({ include: [], exclude: ["f.ts"], shard: { index: 0, count: 1 } }, input),
    ],
    ["a.ts", "b.ts", "c.ts", "d.ts", "e.ts", "g.ts"],
  );
});
