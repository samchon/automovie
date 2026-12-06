import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { refusal } from "./refusal";

test("refuses the crossing's affordance at the named axis with its repair", () => {
  const refused: AutoMovieMotionHumanRefusal = refusal("crossing.height", "1.4", "above the reach");
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "affordance");
  assert.equal(refused.axis, "crossing.height");
  assert.equal(refused.value, "1.4");
  assert.equal(refused.reason, "above the reach");
  assert.equal(refused.fix, "align the approach and select a reachable fixed crossing geometry");
});
