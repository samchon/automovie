import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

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
