import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkReachLower } from "./prepareHumanTrunkReachLower";

const lower = prepareHumanTrunkReachLower(0.5);

test("lowers the shoulder by the drop that brings the target onto the reach's sphere", () => {
  // Across 0.3, so the sphere reaches 0.4 below; a target 0.9 below needs 0.5 more.
  assert.ok(nclose(lower({ shoulder: { x: 0, y: 1.4, z: 0 }, target: { x: 0.3, y: 0.5, z: 0 } })!, 0.5, 1e-12));
});

test("lowers nothing for a target already within reach or out of reach across", () => {
  assert.equal(lower({ shoulder: { x: 0, y: 1.4, z: 0 }, target: { x: 0.3, y: 1.1, z: 0 } }), null);
  assert.equal(lower({ shoulder: { x: 0, y: 1.4, z: 0 }, target: { x: 0, y: 0, z: 0.6 } }), null);
});
