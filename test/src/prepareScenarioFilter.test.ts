import assert from "node:assert/strict";
import { test } from "vitest";
import { prepareScenarioFilter } from "./prepareScenarioFilter";

void test("discovers without admitting modules and freezes the names eligible for execution", async () => {
  const names = ["test_plane.ts", "test_pose_arms.ts", "test_pose_slow.ts"];
  const discoveryDecisions: boolean[] = [];
  const admits = await prepareScenarioFilter(
    ["--include=pose", "--exclude=slow"],
    async (probe) => {
      for (const name of names) discoveryDecisions.push(probe(name));
    },
  );
  assert.deepEqual(discoveryDecisions, [false, false, false]);
  names.push("test_pose_later.ts");
  assert.deepEqual(names.filter(admits), ["test_pose_arms.ts"]);
});

void test("refuses invalid argv before discovery can be called", async () => {
  const invalid = [
    ["--include"], ["--exclude"], ["--include", "--exclude", "slow"],
    ["--include", "alpha", "--include"], ["--exclude", "slow", "--exclude"],
    ["--include="], ["--exclude=   "], ["--include", "\t"], ["--include", ""],
    ["--exclude", "\n"], ["--include=-wrong"], ["--inculde", "alpha"],
    ["--include", "alpha", "--typo"], ["alpha", "--include", "beta"],
    ["--"], ["-x"], ["--include=alpha", "beta"], ["--include", "alpha", "-x"],
  ];
  let discoveries = 0;
  for (const argv of invalid)
    await assert.rejects(() => prepareScenarioFilter(argv, async () => { ++discoveries; }));
  assert.equal(discoveries, 0);
});

void test("refuses an empty inventory and keeps a discovery failure's identity", async () => {
  await assert.rejects(() => prepareScenarioFilter([], async () => undefined), /selection matched nothing/);
  const failure = new Error("cannot enumerate the scenario directory");
  await assert.rejects(
    () => prepareScenarioFilter([], async () => { throw failure; }),
    (caught) => caught === failure,
  );
});
