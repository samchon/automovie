import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import { readDeclaredHumanTetherProp } from "./readDeclaredHumanTetherProp";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

describe("readDeclaredHumanTetherProp", async () => {
  const rod: IAutoMovieMotionHumanProp = {
    subject: "rod",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
  };
  const { state } = await standingPerformanceState([rod]);

  test("returns the prop when its state is found", () => {
    assert.equal(readDeclaredHumanTetherProp(state.props[0], "rod"), rod);
  });

  test("refuses an absent prop state on the tether axis", () => {
    assert.throws(
      () => readDeclaredHumanTetherProp(undefined, "ghost"),
      (error: unknown): boolean =>
        isHumanMotionAbort(error) &&
        error.axis === "tether" &&
        error.value === "ghost",
    );
  });
});
