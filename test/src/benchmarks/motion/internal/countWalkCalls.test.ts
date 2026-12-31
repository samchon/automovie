import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { test } from "vitest";

import { countWalkCalls } from "./countWalkCalls.ts";

test("count selected entries by owner and offset while preserving results and exceptions", () => {
  const counter = countWalkCalls();
  const target = {};
  const code = `
    "use strict";
    const text = "π function solvePose() {}";
    function solvePose(x) { "use strict"; if (this !== undefined) throw Error("receiver"); return x + 1; }
    const poseFor2 = (x) => ({ value: solvePose(x) });
    const service = { solvePose(x) { if (x < 0) throw Error("negative"); return poseFor2(x).value; } };
    function unselected(x) { return service.solvePose(x); }
    unselected;
  `;
  const bundle = counter.instrumentBundle("D:\\root\\packages\\kinematics\\src\\index.ts", code, target);
  const invoke = runInNewContext(bundle, { module: target }) as (x: number) => number;
  const partial = (): never => assert.fail("A short request produced a partial count");
  assert.throws(() => counter.measure(() => invoke(-1), partial), /negative/u);
  const result = counter.measure(() => invoke(41), partial);
  assert.equal(result.value, 42);
  assert.deepEqual(result.calls, {
    ["kinematics/src/index.ts#solvePose@" + code.indexOf("function solvePose(x)")]: 1,
    ["kinematics/src/index.ts#poseFor2@" + code.indexOf("(x) =>")]: 1,
    ["kinematics/src/index.ts#solvePose@" + code.indexOf("solvePose(x) { if")]: 1,
  });
  assert.deepEqual(counter.measure(() => 3, partial).calls, {});
});

test("a synchronous walk keeps a cumulative checkpoint without clearing final counts", () => {
  let now = 0;
  const counter = countWalkCalls(() => now);
  const target = {};
  const code = "function solvePose() {} solvePose;";
  const bundle = counter.instrumentBundle("/repo/packages/kinematics/src/index.ts", code, target);
  const invoke = runInNewContext(bundle, { module: target }) as () => void;
  const snapshots: Record<string, number>[] = [];
  const result = counter.measure(() => {
    now = 10000;
    for (let i = 0; i < 8193; ++i) invoke();
  }, (calls, stack) => {
    assert.match(stack, /solvePose/u);
    snapshots.push(calls);
  });
  const key = "kinematics/src/index.ts#solvePose@0";
  assert.deepEqual(snapshots, [{ [key]: 4096 }]);
  assert.deepEqual(result.calls, { [key]: 8193 });
});
