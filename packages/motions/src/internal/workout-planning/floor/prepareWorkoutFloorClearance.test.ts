import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareWorkoutFloorClearance } from "./prepareWorkoutFloorClearance";

describe("prepareWorkoutFloorClearance", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = motionActionContext(body, {}).entry.posture;
  const clearance = prepareWorkoutFloorClearance(body, ["hips", "leftFoot", "rightFoot"]);

  test("returns 0 when the requested bones sit above the floor and reports exact penetration depth when lowered below y = 0", () => {
    const elevated = { ...posture, limbs: {}, root: { ...posture.root, y: posture.root.y + 0.2 } };
    assert.equal(clearance(elevated), 0);

    const sunk = { ...posture, limbs: {}, root: { ...posture.root, y: posture.root.y - 0.15 } };
    const deeper = { ...posture, limbs: {}, root: { ...posture.root, y: posture.root.y - 0.25 } };
    const c1: number = clearance(sunk);
    const c2: number = clearance(deeper);
    assert.ok(c1 > 0.1);
    assert.ok(Math.abs(c2 - c1 - 0.1) < 1e-9);
  });
});
