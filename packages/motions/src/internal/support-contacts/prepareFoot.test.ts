import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import type { IAimed } from "./IAimed";
import type { ISide } from "./ISide";
import { prepareFoot } from "./prepareFoot";

const side = { toes: "leftToes", toe: { x: 0, y: -1, z: 0 }, foot: /leftFoot/ } as unknown as ISide;
const aim = (floor: boolean) => ({ point: { x: 0, y: 0, z: 0.3 }, floor, axes: ["y"] }) as unknown as IAimed;

test("aims the toes, bearing on the foot only on the floor", () => {
  const form = prepareFoot(side, { part: "leftFoot", kind: "bear", target: "on" }, false)(aim(true));
  assert.deepEqual(form, { target: { bone: "leftToes", goal: { x: 0, y: 0, z: 0.3 }, axes: ["y"] }, bearing: side.foot });
  assert.equal("bearing" in prepareFoot(side, { part: "leftFoot", kind: "bear", target: "on" }, false)(aim(false)), false);
});

test("turns the toe normal down, or against a world point's outward normal, when asked", () => {
  const down = prepareFoot(side, { part: "leftFoot", kind: "bear", target: "on" }, true)(aim(true));
  assert.deepEqual(down.target.normal?.world, { x: 0, y: -1, z: 0 });
  const wall = prepareFoot(
    side,
    { part: "leftFoot", kind: "bear", target: { kind: "point", frame: "world", at: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 0, z: -2 } } } as never,
    true,
  )(aim(false));
  assert.ok(vclose(wall.target.normal!.world, { x: 0, y: 0, z: 1 }, 1e-15));
});
