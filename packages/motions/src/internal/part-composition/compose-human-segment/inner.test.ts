import type { IAutoMovieMotionHumanComposed } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { inner } from "./inner";

test("inner", async (t) => {
  const over: IAutoMovieMotionHumanComposed.IFits = {
    leaf: [],
    carried: { leftArm: { swivel: 0.1, branch: 1 } },
  };
  const near: IAutoMovieMotionHumanComposed.INear = {
    tolerance: 0.05,
    fits: { leaf: [], carried: {}, over },
  };

  await t.test("continues the branch's own fits", () => {
    assert.deepEqual(inner(near, "over"), { tolerance: 0.05, fits: over });
  });

  await t.test("continues nothing on a branch the nearby second lacks", () => {
    assert.deepEqual(inner(near, "without"), {
      tolerance: 0.05,
      fits: { leaf: [], carried: {} },
    });
  });

  await t.test("has no nearby second to continue without one", () => {
    assert.equal(inner(undefined, "over"), undefined);
  });
});
