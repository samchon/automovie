import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";

/** A linear scalar on [0, 1] from `from` to `to`. */
function line(from: number, to: number): IAutoMovieMotionHumanPreparedCurve {
  return { times: [0, 1], width: 1, degree: 1, coefficients: [from, to - from] };
}

test("multiplies the weight by the mask and reads the track only while preparing", () => {
  let reads: number = 0;
  const weight: IAutoMovieMotionHumanPreparedCurve = line(0, 1);
  const mask: IAutoMovieMotionHumanPreparedCurve = line(1, 0.5);
  const read = prepareReadPreparedWeight({
    get weight(): IAutoMovieMotionHumanPreparedCurve {
      ++reads;
      return weight;
    },
    get mask(): IAutoMovieMotionHumanPreparedCurve {
      ++reads;
      return mask;
    },
  });
  const prepared: number = reads;
  assert.ok(prepared > 0);
  for (const t of [1, 0, 0.5, 0.25, 1, 0.5])
    assert.ok(Math.abs(read(t) - t * (1 - 0.5 * t)) < 1e-12, `t=${t}`);
  // Sampling, shuffled and repeated, takes neither curve from the track again.
  assert.equal(reads, prepared);
});

test("reads a track without weight or mask as fully on", () => {
  const read = prepareReadPreparedWeight({});
  for (const t of [0, 0.5, 3]) assert.equal(read(t), 1);
  assert.equal(prepareReadPreparedWeight({ mask: line(1, 0.5) })(1), 0.5);
});
