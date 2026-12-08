import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionWarp } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanWarpMask } from "./admitHumanWarpMask";

describe("admitHumanWarpMask", () => {
  test("passes undefined and boundary [0, 1] weights with rotationRate >= 1, and refuses out-of-range weights or sub-unit rotationRate", () => {
    assert.equal(admitHumanWarpMask(undefined), undefined);

    const valid: IAutoMovieMotionWarp.IMask = {
      translation: { x: 0, y: 0.5, z: 1 },
      rotation: 1,
      rotationRate: 1,
    };
    assert.equal(admitHumanWarpMask(valid), valid);

    assert.throws(
      (): IAutoMovieMotionWarp.IMask | undefined =>
        admitHumanWarpMask({ translation: { x: 0.5, y: -0.01, z: 0.5 } }),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "parameter" &&
        err.axis === "mask",
    );

    assert.throws(
      (): IAutoMovieMotionWarp.IMask | undefined =>
        admitHumanWarpMask({ rotation: 1.05 }),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "parameter" &&
        err.axis === "mask",
    );

    assert.throws(
      (): IAutoMovieMotionWarp.IMask | undefined =>
        admitHumanWarpMask({ rotation: 0.8, rotationRate: 0.99 }),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "parameter" &&
        err.axis === "mask.rotationRate" &&
        err.value === 0.99,
    );
  });
});
