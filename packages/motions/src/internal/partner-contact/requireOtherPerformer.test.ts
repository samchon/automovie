import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireOtherPerformer } from "./requireOtherPerformer";

describe("requireOtherPerformer", () => {
  test("admits a distinct partner and refuses the performer itself on the partner axis", () => {
    assert.equal(requireOtherPerformer("a", "b", "a high five needs two hands"), undefined);
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      requireOtherPerformer("a", "a", "a high five needs two hands"),
    );
    assert.deepEqual([refusal?.kind, refusal?.axis, refusal?.value, refusal?.reason], [
      "parameter", "partner", "a", "a high five needs two hands",
    ]);
  });
});
