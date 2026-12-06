import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanTetherStretch } from "./readHumanTetherStretch";

describe("readHumanTetherStretch", () => {
  test("reads the chord beyond the line's length", () => {
    // A 3-4-5 chord against a 4 m line stretches it by 1 m.
    assert.equal(
      readHumanTetherStretch({ from: { x: 0, y: 0, z: 0 }, to: { x: 3, y: 4, z: 0 }, length: 4, taut: true }),
      1,
    );
  });

  test("reads no stretch for a slack line or one exactly taut", () => {
    for (const length of [5, 6])
      assert.equal(
        readHumanTetherStretch({ from: { x: 1, y: 1, z: 1 }, to: { x: 1, y: 4, z: 5 }, length, taut: false }),
        0,
        `length ${length}`,
      );
  });
});
