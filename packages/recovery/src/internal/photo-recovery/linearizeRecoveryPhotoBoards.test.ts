import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRecoveryPhotoBoardRay } from "./IRecoveryPhotoBoardRay";
import { linearizeRecoveryPhotoBoards } from "./linearizeRecoveryPhotoBoards";

test("twenty boards store only the common lens and one pose per pixel row", (): void => {
  const ray: IRecoveryPhotoBoardRay = {
    rotated: [1, 2, 0], depth: 4, x: 0.25, y: 0.5,
    sample: { u: 0.25, v: 0.5, pixel: [250, 500] },
  };
  const rays = Array.from({ length: 20 }, () => Array.from({ length: 54 }, () => ray));
  const trial = {
    rays, cost: 0, maximumErrorPx: 0, residuals: new Array<number>(3 * 20 * 54).fill(0),
  };
  const lens = { matrix: [1000, 0, 0, 0, 1000, 0, 0, 0, 1], distortion: null };
  for (const columns of [[], [[0], [1], [2], [3], [4]]]) {
    const design = linearizeRecoveryPhotoBoards(trial, lens, columns);
    assert.ok(design);
    assert.equal(design.rows.length, 2160);
    assert.equal(design.blocks.width, columns.length + 120);
    assert.equal(design.rows.reduce((sum, row) => sum + row.length, 0), 2160 * (columns.length + 6));
    for (const [i, offset] of design.blocks.offsets.entries())
      assert.equal(offset, columns.length + 6 * Math.floor(i / 108));
    if (columns.length) {
      assert.deepEqual(design.rows[0]!.slice(0, 5), [250, 0, 0.5, 1, 0]);
      assert.deepEqual(design.rows.at(-1)!.slice(0, 5), [0, 500, 0, 0, 1]);
    }
  }
});
