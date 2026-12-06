import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanWeaponDefenceClassify } from "./humanWeaponDefenceClassify";

test("grades a defence by its margin against half the defending movement", () => {
  // In time with any non-negative margin; late while the shortfall is under
  // half the movement time; failed from there on.
  assert.equal(humanWeaponDefenceClassify(0, 0.4), "inTime");
  assert.equal(humanWeaponDefenceClassify(0.1, 0.4), "inTime");
  assert.equal(humanWeaponDefenceClassify(-0.19, 0.4), "late");
  assert.equal(humanWeaponDefenceClassify(-0.2, 0.4), "fail");
  assert.equal(humanWeaponDefenceClassify(-1, 0.4), "fail");
});
