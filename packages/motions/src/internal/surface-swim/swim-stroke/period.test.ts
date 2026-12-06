import { captureRefusal } from "../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { KEY_SECONDS } from "./KEY_SECONDS";
import { period } from "./period";

describe("period", () => {
  test("adds a keyed stroke's key intervals at the reference tempo and scales them with the tempo", () => {
    for (const stroke of ["breaststroke", "backstroke", "float"] as const) {
      let sum: number = 0;
      for (const seconds of KEY_SECONDS[stroke]) sum += seconds;
      assert.ok(nclose(period(stroke, 1), sum, 1e-12), stroke);
      assert.ok(nclose(period(stroke, 1.5), 1.5 * sum, 1e-12), stroke);
    }
  });

  test("keeps the butterfly at its one measured cadence and refuses any other tempo", () => {
    assert.ok(period("butterfly", 1) > 0);
    for (const tempo of [0.9, 1.1]) {
      const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(AutoMovieMotionHumanRefusal, () =>
        period("butterfly", tempo),
      );
      assert.equal(refusal?.axis, "tempo");
    }
  });
});
