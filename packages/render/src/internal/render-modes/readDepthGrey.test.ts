import type { IAutoMovieDepthRange } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IDepthGrey } from "./IDepthGrey";
import { readDepthGrey } from "./readDepthGrey";

/** The grey the shader draws at a distance. */
function grey(range: IAutoMovieDepthRange, z: number): number {
  const { inverse, scale, offset }: IDepthGrey = readDepthGrey(range);
  return Math.min(1, Math.max(0, offset + scale * (inverse ? 1 / z : z)));
}

describe("readDepthGrey", (): void => {
  test("runs from white at the near end to black at the far end under both laws", (): void => {
    for (const law of ["linear", "inverse"] as const) {
      const range: IAutoMovieDepthRange = { law, near: 0.285, far: 0.315 };
      assert.ok(Math.abs(grey(range, 0.285) - 1) < 1e-12);
      assert.ok(Math.abs(grey(range, 0.315)) < 1e-12);
      assert.equal(grey(range, 1), 0);
      assert.equal(grey(range, 0.1), 1);
      // A ring 3 cm deep spreads over the picture's greys.
      assert.ok(Math.abs(grey(range, 0.3) - 0.5) < 0.03);
    }
    assert.ok(Math.abs(grey({ law: "inverse", near: 1, far: 4 }, 2) - 1 / 3) < 1e-12);
    assert.equal(grey({ law: "linear", near: 0, far: 20 }, 5), 0.75);
  });

  test("draws a range without length white", (): void => {
    assert.equal(grey({ law: "linear", near: 3, far: 3 }, 3), 1);
    assert.equal(grey({ law: "inverse", near: 3, far: 3 }, 3), 1);
  });

  test("refuses a range the law cannot draw", (): void => {
    for (const [law, near, far] of [
      ["linear", -1, 2],
      ["linear", 2, 1],
      ["linear", 0, 0],
      ["linear", 0, Infinity],
      ["linear", NaN, 1],
      ["inverse", 0, 1],
    ] as const)
      assert.throws((): unknown => readDepthGrey({ law, near, far }), /depth range needs/u);
  });
});
