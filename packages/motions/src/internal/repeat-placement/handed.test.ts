import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanEffector } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { handed } from "./handed";

describe("handed", () => {
  const hand: IAutoMovieMotionHumanEffector = { type: "hand", side: "right" };

  test("keeps a hand effector", () => {
    assert.equal(handed(hand, { type: "twist", effector: hand, angle: 30 }), hand);
  });

  test("refuses a foot for a stroke that moves a hand", () => {
    const foot: IAutoMovieMotionHumanEffector = { type: "foot", side: "left" };
    assert.throws(
      () => handed(foot, { type: "twist", effector: foot, angle: 30 }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "effector" &&
        error.value === "foot" &&
        error.reason === "a twist stroke moves a hand or what it holds, not a foot",
    );
  });
});
