import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanStrokeNeeded } from "./humanStrokeNeeded";

const goal: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: { position: { x: 0, y: 1, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

test("humanStrokeNeeded prefers the stroke stage's effector over the command's", () => {
  assert.deepEqual(
    humanStrokeNeeded({ effector: { type: "hand", side: "left" } }, { type: "twist", effector: { type: "hand", side: "right" }, angle: 30 }),
    { type: "hand", side: "right" },
  );
  assert.deepEqual(
    humanStrokeNeeded({ effector: { type: "hand", side: "left" } }, { type: "slide", goal, along: "line", travel: 0.1 }),
    { type: "hand", side: "left" },
  );
});

test("humanStrokeNeeded refuses when neither names the point that strokes", () => {
  assert.throws(
    () => humanStrokeNeeded({}, { type: "slide", goal, along: "line", travel: 0.1 }),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "effector" && error.value === "slide",
  );
});
