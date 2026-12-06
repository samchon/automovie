import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isHumanTargetTrunk } from "./isHumanTargetTrunk";

test("names the axial bones, the eyes, the jaw and the shoulder girdle as the trunk", () => {
  for (const bone of ["hips", "spine", "chest", "upperChest", "neck", "head", "leftEye", "jaw", "rightShoulder"] as const)
    assert.ok(isHumanTargetTrunk(bone), bone);
});

test("leaves the limbs out", () => {
  for (const bone of ["leftUpperArm", "rightHand", "leftUpperLeg", "rightFoot", "leftIndexProximal"] as const)
    assert.ok(!isHumanTargetTrunk(bone), bone);
});
