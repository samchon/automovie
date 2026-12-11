import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { captureRefusal } from "../test/motions/captureRefusal";

import { requireSurfaceSwimWater } from "./requireSurfaceSwimWater";
import { isHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

describe("requireSurfaceSwimWater", () => {
  test("returns a declared plane, a zero or negative height included", () => {
    for (const water of [0, -2.5, 1.25]) assert.equal(requireSurfaceSwimWater(water), water);
  });

  test("refuses an undeclared plane as a base fault on the water axis", () => {
    const refusal: HumanMotionAbort | null = captureRefusal(isHumanMotionAbort, () =>
      requireSurfaceSwimWater(undefined),
    );
    assert.equal(refusal?.kind, "base");
    assert.equal(refusal?.axis, "water");
  });
});
