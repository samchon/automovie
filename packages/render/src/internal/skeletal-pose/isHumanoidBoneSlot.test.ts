import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { isHumanoidBoneSlot } from "./isHumanoidBoneSlot";

describe("isHumanoidBoneSlot", (): void => {
  test("accepts a humanoid bone slot name", (): void => {
    assert.equal(isHumanoidBoneSlot("hips"), true);
    assert.equal(isHumanoidBoneSlot("leftUpperArm"), true);
  });

  test("refuses a name outside the slots, however it is cased", (): void => {
    assert.equal(isHumanoidBoneSlot("tail"), false);
    assert.equal(isHumanoidBoneSlot("Hips"), false);
    assert.equal(isHumanoidBoneSlot(""), false);
  });
});
