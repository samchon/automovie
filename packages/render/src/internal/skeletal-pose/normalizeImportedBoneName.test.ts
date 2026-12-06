import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalizeImportedBoneName } from "./normalizeImportedBoneName";

describe("normalizeImportedBoneName", (): void => {
  test("lowercases the name and drops the mixamo rig prefix", (): void => {
    assert.equal(normalizeImportedBoneName("mixamorig:LeftArm"), "leftarm");
    assert.equal(normalizeImportedBoneName("mixamorigHips"), "hips");
  });

  test("drops whitespace and every separator", (): void => {
    assert.equal(normalizeImportedBoneName("Left_Fore Arm"), "leftforearm");
    assert.equal(normalizeImportedBoneName("Right.Hand|1-2:3"), "righthand123");
  });
});
