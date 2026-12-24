import assert from "node:assert/strict";
import { test } from "vitest";

import { boxOfPositions } from "./boxOfPositions";

test("holds every point of every list, and nothing where there is none", (): void => {
  assert.deepEqual(boxOfPositions([[0, 0, 0, 2, 4, 0], [], [1, 5, -2]]), {
    min: { x: 0, y: 0, z: -2 }, max: { x: 2, y: 5, z: 0 },
  });
  assert.equal(boxOfPositions([[]]), null);
});
