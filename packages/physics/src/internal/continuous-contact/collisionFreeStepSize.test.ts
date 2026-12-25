import assert from "node:assert/strict";
import { test } from "vitest";

import { collisionFreeStepSize } from "./collisionFreeStepSize";

test("each candidate is asked only up to the earliest impact so far", (): void => {
  const asked: number[] = [];
  const impacts: readonly (number | null)[] = [0.7, 0.35, 0.6, 0.2, null];
  const result = collisionFreeStepSize(impacts.length, (index, most) => {
    asked.push(most);
    const toi: number | null = impacts[index]!;
    return toi !== null && toi <= most ? { status: "hit", toi } : { status: "clear" };
  });
  assert.equal(result.status, "hit");
  assert.equal(result.alphaMax, 0.2);
  assert.equal(result.hitIndex, 3);
  assert.deepEqual(asked, [1, 0.7, 0.35, 0.35, 0.2]);
});
