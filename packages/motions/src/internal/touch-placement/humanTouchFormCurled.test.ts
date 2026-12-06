import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTouchFormCurled } from "./humanTouchFormCurled";

describe("humanTouchFormCurled", () => {
  const effector: { surface: string; curl?: number } = { surface: "indexTip" };

  test("returns the effector itself for a kind that curls nothing", () => {
    for (const kind of ["tap", "pat", "stroke", "rub", "press", "hold"] as const)
      assert.equal(humanTouchFormCurled(effector, kind), effector);
  });

  test("curls the fingers of a squeeze and a scratch, keeping the rest", () => {
    const squeezed = humanTouchFormCurled(effector, "squeeze");
    const scratched = humanTouchFormCurled(effector, "scratch");
    assert.ok((squeezed.curl ?? 0) > 0);
    assert.ok((scratched.curl ?? 0) > 0);
    assert.equal(squeezed.surface, "indexTip");
    assert.equal(effector.curl, undefined);
  });
});
