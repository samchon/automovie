import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanWeaponDefenceClassify } from "../humanWeaponDefenceClassify";
import { humanWeaponDefenceBand } from "./humanWeaponDefenceBand";

test("bounds the margins each outcome admits, the inverse of the grading", () => {
  const movement: number = 0.4;
  for (const margin of [-2, -0.21, -0.2, -0.19, -0.05, 0, 0.3, 5]) {
    const [low, high] = humanWeaponDefenceBand(humanWeaponDefenceClassify(margin, movement), movement);
    assert.ok(low <= margin && margin <= high, `margin ${margin}`);
  }
});

test("joins the bands without a gap", () => {
  assert.deepEqual(humanWeaponDefenceBand("inTime", 0.4), [0, Infinity]);
  assert.deepEqual(humanWeaponDefenceBand("late", 0.4), [-0.2, 0]);
  assert.deepEqual(humanWeaponDefenceBand("fail", 0.4), [-Infinity, -0.2]);
});
