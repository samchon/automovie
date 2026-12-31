import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { preparePoses } from "./preparePoses";

describe("what binds the coordinates of loose joints", (): void => {
  test("reads each joint once, however many bodies carry them", (): void => {
    for (const count of [8, 16]) {
      let reads = 0;
      const rig = { coordinates: [], couplings: [], shares: [], links: [], rig: { joints: [] } };
      const bodies = Array.from({ length: count }, (_, body) => ({ body, rig, pieces: null }));
      // Listed backwards, one joint for each body.
      const joints = Array.from({ length: count }, (_, k) => ({
        get child(): number {
          ++reads;
          return count - 1 - k;
        },
        first: 0,
        freedoms: [],
      }));
      const found = preparePoses(
        createFindingReport("preparePoses"),
        { bodies } as unknown as Parameters<typeof preparePoses>[1],
        { rigids: bodies.map((_, index) => ({ index })), joints } as unknown as Parameters<typeof preparePoses>[2],
      );
      assert.equal(found.poses.length, count);
      assert.equal(reads, count);
    }
  });
});
