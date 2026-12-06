import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireSurfaceSwimWater } from "./requireSurfaceSwimWater";

describe("requireSurfaceSwimWater", () => {
  test("returns a declared plane, a zero or negative height included", () => {
    for (const water of [0, -2.5, 1.25]) assert.equal(requireSurfaceSwimWater(water), water);
  });

  test("refuses an undeclared plane as a base fault on the water axis", () => {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      requireSurfaceSwimWater(undefined),
    );
    assert.equal(refusal?.kind, "base");
    assert.equal(refusal?.axis, "water");
  });
});
