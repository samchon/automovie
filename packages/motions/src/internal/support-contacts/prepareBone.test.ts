import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAimed } from "./IAimed";
import type { Region } from "./Region";
import { prepareBone } from "./prepareBone";

const region = { bone: "hips", point: { x: 0, y: -0.1, z: -0.1 }, normal: { x: 0, y: 0, z: -1 } } as unknown as Region;
const goal = { x: 0.2, y: 0.4, z: 0 };
const aim = (floor: boolean) => ({ point: goal, floor, axes: ["y"] }) as unknown as IAimed;

test("bears the bone itself on a floor goal", () => {
  const bearing = /back/;
  assert.deepEqual(prepareBone("spine", region, bearing, true)(aim(true)), { target: { bone: "spine", goal, axes: ["y"] }, bearing });
});

test("aims the region's point off the floor, its normal down only when asked", () => {
  assert.deepEqual(prepareBone("spine", region, /back/, false)(aim(false)), {
    target: { bone: "hips", point: region.point, goal, axes: ["y"] },
  });
  assert.deepEqual(prepareBone("spine", region, /back/, true)(aim(false)).target.normal, {
    local: region.normal,
    world: { x: 0, y: -1, z: 0 },
  });
});
