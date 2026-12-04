import { assert, test } from "../../../tooling/test-runner/src/support/unit";
import { shotBeat } from "./shotBeat";

test("strips only the leading shot prefix", () => {
  assert.equal(shotBeat("shot:storm"), "storm");
  assert.equal(shotBeat("storm"), "storm");
  assert.equal(shotBeat("a:shot:b"), "a:shot:b");
});
