import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAimed } from "./IAimed";
import type { Region } from "./Region";
import { prepareHeel } from "./prepareHeel";

const heel = { bone: "leftFoot", point: { x: 0, y: -0.07, z: -0.05 }, normal: { x: 0, y: -1, z: 0 } } as unknown as Region;
const aimed = { point: { x: 0.1, y: 0, z: 0.2 }, axes: ["x", "y", "z"] } as unknown as IAimed;

test("aims the heel at the point on the asked axes", () => {
  const form = prepareHeel(heel, undefined)(aimed);
  assert.deepEqual(form.target, { bone: "leftFoot", point: heel.point, goal: aimed.point, axes: aimed.axes });
});

test("turns the heel's normal against the support's outward normal when one is given", () => {
  const form = prepareHeel(heel, { x: 0, y: 1, z: 0 })(aimed);
  assert.deepEqual(form.target.normal, { local: heel.normal, world: { x: -0, y: -1, z: -0 } });
});
