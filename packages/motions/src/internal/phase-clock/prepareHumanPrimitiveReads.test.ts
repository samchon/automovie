import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareHumanPrimitiveReads } from "./prepareHumanPrimitiveReads";

test("reads every channel when the primitive states none", () => {
  const reads = prepareHumanPrimitiveReads(undefined);
  assert.equal(reads.read(0), 511);
  assert.deepEqual(reads.options, [511]);
});

test("reads its fixed channels at every second", () => {
  // root 1 and trunk 2.
  const reads = prepareHumanPrimitiveReads(["root", "trunk"]);
  assert.deepEqual([reads.read(0), reads.read(5)], [3, 3]);
  assert.deepEqual(reads.options, [3]);
});

test("reads the option its selector picks at each second, listing every option", () => {
  // The head alone (4) before 1 s, both arms (128 + 256) after.
  const reads = prepareHumanPrimitiveReads({
    type: "sampled",
    options: [["head"], ["leftArm", "rightArm"]],
    select: (t: number): number => (t < 1 ? 0 : 1),
  });
  assert.deepEqual([reads.read(0.5), reads.read(1.5)], [4, 384]);
  assert.deepEqual(reads.options, [4, 384]);
});
