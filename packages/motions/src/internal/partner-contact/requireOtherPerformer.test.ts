import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { captureRefusal } from "../test/motions/captureRefusal";

import { requireOtherPerformer } from "./requireOtherPerformer";
import { isHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

describe("requireOtherPerformer", () => {
  test("admits a distinct partner and refuses the performer itself on the partner axis", () => {
    assert.equal(requireOtherPerformer("a", "b", "a high five needs two hands"), undefined);
    const refusal: HumanMotionAbort | null = captureRefusal(isHumanMotionAbort, () =>
      requireOtherPerformer("a", "a", "a high five needs two hands"),
    );
    assert.deepEqual([refusal?.kind, refusal?.axis, refusal?.value, refusal?.reason], [
      "parameter", "partner", "a", "a high five needs two hands",
    ]);
  });
});
