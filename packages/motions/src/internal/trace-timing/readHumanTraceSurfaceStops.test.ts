import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanTraceSurfaceStops } from "./readHumanTraceSurfaceStops";

describe("readHumanTraceSurfaceStops", () => {
  test("lists the window's ends and each transition once, in order", () => {
    assert.deepEqual(
      readHumanTraceSurfaceStops(
        [
          { start: 1, end: 1.5 },
          { start: 2, end: 3 },
        ],
        1,
        3,
      ),
      [1, 1.5, 2, 3],
    );
  });

  test("keeps only the window's ends when no surface span exists", () => {
    assert.deepEqual(readHumanTraceSurfaceStops([], 0.5, 2), [0.5, 2]);
  });
});
