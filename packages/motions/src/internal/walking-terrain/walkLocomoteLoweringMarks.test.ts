import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { walkLocomoteLoweringMarks } from "./walkLocomoteLoweringMarks";

test("marks each swing's leaving then its landing, in order", () => {
  assert.deepEqual(
    walkLocomoteLoweringMarks([
      { side: "left", place: 0, off: 0.1, on: 0.5 },
      { side: "right", place: 1, off: 0.6, on: 1 },
    ]),
    [0.1, 0.5, 0.6, 1],
  );
  assert.deepEqual(walkLocomoteLoweringMarks([]), []);
});
