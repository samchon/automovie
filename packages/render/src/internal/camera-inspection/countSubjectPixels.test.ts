import assert from "node:assert/strict";
import { test } from "vitest";

import { countSubjectPixels } from "./countSubjectPixels";

function picture(bodies: readonly number[]): Float32Array {
  return Float32Array.from(bodies.flatMap((body: number): number[] => [1, body, 0, 0]));
}

test("counts a subject's samples alone, those left and what hides the others", (): void => {
  // Bodies 3 and 4 are the subject; the last two samples never show it.
  assert.deepEqual(
    countSubjectPixels(
      picture([3, 3, 4, 4, 0, 0]),
      picture([3, 7, 4, 9, 7, 0]),
      (body: number): boolean => body === 3 || body === 4,
    ),
    { isolated: 4, visible: 2, hiders: new Map([[7, 1], [9, 1]]) },
  );
});
