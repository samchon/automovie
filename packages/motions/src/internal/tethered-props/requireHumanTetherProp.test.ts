import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireHumanTetherProp } from "./requireHumanTetherProp";

describe("requireHumanTetherProp", async () => {
  const rod: IAutoMovieMotionHumanProp = {
    subject: "rod",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
  };
  const { state } = await standingPerformanceState([rod]);

  test("returns a declared prop by subject and refuses an unknown subject", () => {
    assert.equal(requireHumanTetherProp(state, "rod"), rod);
    assert.throws(
      () => requireHumanTetherProp(state, "unknown"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "tether" &&
        error.value === "unknown",
    );
  });
});
