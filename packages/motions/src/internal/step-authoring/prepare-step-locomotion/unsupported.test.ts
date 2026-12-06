import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { unsupported } from "./unsupported";

test("refuses the stepping gait's parameter on the named axis with the given repair", () => {
  const refused: AutoMovieMotionHumanRefusal = unsupported("terrain", "stairs", "walk the stairs instead");
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "parameter");
  assert.equal(refused.axis, "terrain");
  assert.equal(refused.value, "stairs");
  assert.equal(refused.reason, "the level stepping gait does not support terrain for this route");
  assert.equal(refused.fix, "walk the stairs instead");
  assert.equal(unsupported("terrain", null, "walk").value, null);
});
