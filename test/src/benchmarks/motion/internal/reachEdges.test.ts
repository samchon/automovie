import assert from "node:assert/strict";
import { test } from "vitest";

import { reachEdges } from "./reachEdges.ts";

test("an earlier release keeps the two sides of the transfer even when reported last", () => {
  const interval = (start: number, end: number) => ({ start, end });
  const first = reachEdges(
    [
      { name: "leftHolds", interval: interval(4, 4.1), worst: 4.1 },
      { name: "rightHolds", interval: interval(3, 3.4), worst: 3.35 },
    ],
    [
      { statement: { path: ["right"] }, interval: interval(1, 3) },
      { statement: { path: ["left"] }, interval: interval(3, 4.43) },
    ],
  );
  assert.equal(first?.name, "rightHolds");
  assert.deepEqual(first?.begin, {
    second: 3,
    left: [["right"]],
    right: [["left"]],
  });
  assert.deepEqual(first?.peak, {
    second: 3.35,
    left: [["left"]],
    right: [["left"]],
  });
  assert.deepEqual(reachEdges([], []), null);
});
