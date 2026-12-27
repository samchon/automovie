import type { IAutoMoviePoseKeypointMiss } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { collectPoseMisses } from "./collectPoseMisses";

test("extends duplicate layers separately and stops a run after an unreported frame", () => {
  const result: IAutoMoviePoseKeypointMiss[] = [];
  const miss = collectPoseMisses(result);
  for (const frame of [0, 1, 2, 4]) {
    miss("actor", frame, [{ reason: "no" }, { reason: "lens" }]);
    miss(null, frame, [{ reason: "no lens" }]);
    if (frame < 2) miss("actor", frame, [{ reason: "no lens" }]);
  }
  assert.deepEqual(result.map(({ node, first, last, reason }) => [node, first, last, reason]), [
    ["actor", 0, 2, "no lens"], [null, 0, 2, "no lens"], ["actor", 0, 1, "no lens"],
    ["actor", 4, 4, "no lens"], [null, 4, 4, "no lens"],
  ]);
});

for (const count of [8, 16])
  test(`records ${count} distinct misses without reading old output rows`, () => {
    const result: IAutoMoviePoseKeypointMiss[] = [];
    const miss = collectPoseMisses(result);
    let reads = 0;
    for (let i = 0; i < count; ++i) {
      miss("actor", i, [{ reason: String(i) }]);
      const row = result[i]!;
      Object.defineProperty(result, i, { get() {
        ++reads;
        return row;
      } });
    }
    assert.equal(result.length, count);
    assert.equal(reads, 0);
  });
