import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { instanceHeadingRadians } from "./instanceHeadingRadians";

test("turns degrees into radians by multiplying by pi before dividing by 180", () => {
  assert.equal(instanceHeadingRadians(180), Math.PI);
  assert.equal(instanceHeadingRadians(-90), -Math.PI / 2);
  assert.equal(instanceHeadingRadians(0), 0);
  // The engine's order of operations, to the last bit.
  assert.equal(instanceHeadingRadians(37), (37 * Math.PI) / 180);
});
