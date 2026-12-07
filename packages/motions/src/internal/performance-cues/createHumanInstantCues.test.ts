
import assert from "node:assert/strict";
import { test } from "vitest";
import { createHumanInstantCues } from "./createHumanInstantCues";

const SOURCE = {
  instants: [
    { label: "hit", time: 2 },
    { label: "fall", time: 1 },
    { label: "hit", time: 1 },
  ],
};

test("cues each labelled instant in time order, ties in declared order", () => {
  assert.deepEqual(createHumanInstantCues(SOURCE), [
    { name: "fall", time: 1 },
    { name: "hit", time: 1 },
    { name: "hit", time: 2 },
  ]);
});

test("keeps only the named labels", () => {
  assert.deepEqual(createHumanInstantCues(SOURCE, ["hit"]), [
    { name: "hit", time: 1 },
    { name: "hit", time: 2 },
  ]);
  assert.deepEqual(createHumanInstantCues(SOURCE, []), []);
});
