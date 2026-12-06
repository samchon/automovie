import type { IAutoMovieSwivelSeed } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { PrepareHumanFreeCurveIntervalsSeeds as Seeds } from "./PrepareHumanFreeCurveIntervalsSeeds";
import { prepareHumanFreeCurveIntervalsSeedAt } from "./prepareHumanFreeCurveIntervalsSeedAt";

function seed(swivel: number): IAutoMovieSwivelSeed {
  return { swivel, branch: 0 };
}

const SEEDS: Seeds = { leftArm: seed(1), rightArm: seed(2), leftLeg: seed(3), rightLeg: null };

test("reads each limb's own seed", () => {
  assert.equal(prepareHumanFreeCurveIntervalsSeedAt("leftArm")(SEEDS), SEEDS.leftArm);
  assert.equal(prepareHumanFreeCurveIntervalsSeedAt("rightArm")(SEEDS), SEEDS.rightArm);
  assert.equal(prepareHumanFreeCurveIntervalsSeedAt("leftLeg")(SEEDS), SEEDS.leftLeg);
  assert.equal(prepareHumanFreeCurveIntervalsSeedAt("rightLeg")(SEEDS), null);
});

test("reads the right leg's seed for any other name", () => {
  assert.equal(prepareHumanFreeCurveIntervalsSeedAt("head")({ rightLeg: seed(4) })?.swivel, 4);
});
