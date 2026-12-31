import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { mergeSeconds } from "./mergeSeconds";

describe("merging ascending runs of seconds", (): void => {
  test("gives the distinct seconds strictly inside, in order", (): void => {
    const runs = [[0, 2, 2, 5, 9], [], [1, 2, 9, 12], [-3, 5, 7]];
    assert.deepEqual(mergeSeconds(runs, 0, 9), [1, 2, 5, 7]);
    assert.deepEqual(mergeSeconds([...runs].reverse(), 0, 9), [1, 2, 5, 7]);
    assert.deepEqual(mergeSeconds([], 0, 9), []);
    assert.deepEqual(mergeSeconds([[3, 3, 4]], 0, 9), [3, 4]);
  });

  test("gives what listing everything and sorting it gives", (): void => {
    for (let count = 0; count <= 9; ++count) {
      // Runs of unlike lengths whose seconds meet each other and both ends.
      const runs = Array.from({ length: count }, (_, run) =>
        Array.from({ length: (run * 5) % 7 }, (_, k) => (run % 3) + k * (1 + (run % 4))));
      const expected = [...new Set(runs.flat())].filter((second) => second > 1 && second < 12).sort((a, b) => a - b);
      assert.deepEqual(mergeSeconds(runs, 1, 12), expected, `${count} runs`);
    }
  });

  test("reads each given second a bounded number of times and sorts nothing", (): void => {
    for (const count of [8, 16]) {
      let reads = 0;
      const runs = Array.from({ length: count }, (_, run) =>
        new Proxy(Array.from({ length: 4 }, (_, k) => 1 + run + count * k), {
          get(target, key, receiver): unknown {
            if (typeof key === "string" && key !== "length") ++reads;
            return Reflect.get(target, key, receiver);
          },
        }));
      const sort = vi.spyOn(Array.prototype, "sort");
      let merged: number[];
      try {
        merged = mergeSeconds(runs, 0, 1000);
        assert.equal(sort.mock.calls.length, 0);
      } finally {
        sort.mockRestore();
      }
      assert.deepEqual(merged, Array.from({ length: 4 * count }, (_, k) => k + 1));
      assert.ok(reads <= 3 * 4 * count, `${reads} reads for ${4 * count} seconds`);
    }
  });
});
