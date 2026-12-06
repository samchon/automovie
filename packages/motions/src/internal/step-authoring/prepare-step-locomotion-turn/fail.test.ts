import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { fail } from "./fail";

test("throws the cut refusal on the named axis with its repair", () => {
  assert.throws(
    () => fail("start", 0.5, "no shared stance"),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "cut" &&
      error.axis === "start" &&
      error.value === 0.5 &&
      error.reason === "no shared stance" &&
      error.fix === "cut on a shared ground stance and continue directly from the cut second",
  );
});
