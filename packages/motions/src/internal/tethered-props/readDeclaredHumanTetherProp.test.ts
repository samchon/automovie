import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readDeclaredHumanTetherProp } from "./readDeclaredHumanTetherProp";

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
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "tether" &&
        error.value === "ghost",
    );
  });
});
