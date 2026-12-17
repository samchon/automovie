import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { fitPhotoWorkingSize } from "./fitPhotoWorkingSize";
import type { IPhotoSize } from "./IPhotoSize";

describe("fitPhotoWorkingSize", () => {
  it("keeps an image within the budget", () => {
    assert.deepEqual(fitPhotoWorkingSize(640, 480, 640 * 480), { width: 640, height: 480 });
  });

  it("shrinks to the largest aspect-keeping size within the budget", () => {
    for (const [width, height, pixels] of [
      [4000, 3000, 1_000_000],
      [6000, 8000, 2_000_000],
      [8064, 6048, 4_194_304],
      [1001, 999, 1000],
    ] as const) {
      const size: IPhotoSize = fitPhotoWorkingSize(width, height, pixels);
      assert.ok(size.width * size.height <= pixels);
      assert.ok(size.width <= width && size.height <= height);
      // Rounding down moves each side by under one pixel from the exact
      // aspect-keeping size W/s × H/s, so w·H − h·W lies strictly between −H
      // and W.
      assert.ok(
        Math.abs(size.width * height - size.height * width) < Math.max(width, height),
      );
      // One more pixel on both sides would pass the exact size and the budget.
      assert.ok((size.width + 1) * (size.height + 1) > pixels);
    }
  });

  it("keeps a sliver within the budget", () => {
    assert.deepEqual(fitPhotoWorkingSize(10_000, 1, 100), { width: 100, height: 1 });
    assert.deepEqual(fitPhotoWorkingSize(1, 10_000, 100), { width: 1, height: 100 });
  });
});
