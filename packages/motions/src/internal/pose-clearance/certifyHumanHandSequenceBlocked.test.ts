import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { certifyHumanHandSequenceBlocked } from "./certifyHumanHandSequenceBlocked";

test("refuses the hand keys' reach at the blocked key with its repair", () => {
  const refused: AutoMovieMotionHumanRefusal = certifyHumanHandSequenceBlocked(2, "the fingers pass through each other");
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "reach");
  assert.equal(refused.axis, "keys");
  assert.equal(refused.value, 2);
  assert.equal(refused.reason, "the fingers pass through each other");
  assert.equal(refused.fix, "change the digit angles or add a clear intermediate key");
});
