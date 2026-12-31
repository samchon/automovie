import assert from "node:assert/strict";
import { test } from "vitest";

import { listGarmentTies } from "./listGarmentTies";

test("an overlay is tied along its runs, and of the closures those that are shut", (): void => {
  const particles: readonly number[] = [0, 1, 2, 2, 3];
  assert.deepEqual(
    listGarmentTies({
      particles: [...particles],
      overlays: [{ id: "pocket", side: "outer", above: [3, 4], below: [0, 1] }],
      closures: [{ id: "low", left: 0, right: 4 }, { id: "high", left: 1, right: 3 }],
    }, ["high"]),
    [[2, 0], [3, 1], [1, 2]],
  );
});

test("a button at a sewn endpoint adds no tie from the particle to itself", () => {
  assert.deepEqual(listGarmentTies({
    particles: [0, 1, 1, 2],
    closures: [
      { id: "sewn", left: 1, right: 2 },
      { id: "free", left: 0, right: 3 },
    ],
  }, ["sewn", "free"]), [[0, 2]]);
});
