import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISeatedAnkleCrossLegPose } from "./ISeatedAnkleCrossLegPose";
import { prepareSeatedAnkleCrossInterpolation } from "./prepareSeatedAnkleCrossInterpolation";

describe("prepareSeatedAnkleCrossInterpolation", () => {
  const a: ISeatedAnkleCrossLegPose = {
    hip: { bone: "leftUpperLeg", flexion: 90, abduction: 0, twist: 10 },
    knee: { bone: "leftLowerLeg", flexion: 90, abduction: null, twist: null },
  };
  const b: ISeatedAnkleCrossLegPose = {
    hip: { bone: "leftUpperLeg", flexion: 110, abduction: -20, twist: null },
    knee: { bone: "leftLowerLeg", flexion: 60, abduction: null, twist: 4 },
  };

  test("reads each end's angles at zero and one, missing angles neutral", () => {
    const at = prepareSeatedAnkleCrossInterpolation(a, b);
    assert.deepEqual(at(0), {
      hip: { bone: "leftUpperLeg", flexion: 90, abduction: 0, twist: 10 },
      knee: { bone: "leftLowerLeg", flexion: 90, abduction: 0, twist: 0 },
    });
    assert.deepEqual(at(1), {
      hip: { bone: "leftUpperLeg", flexion: 110, abduction: -20, twist: 0 },
      knee: { bone: "leftLowerLeg", flexion: 60, abduction: 0, twist: 4 },
    });
  });

  test("moves every angle linearly with the fraction", () => {
    const at = prepareSeatedAnkleCrossInterpolation(a, b);
    const quarter = at(0.25);
    assert.equal(quarter.hip.flexion, 95);
    assert.equal(quarter.hip.abduction, -5);
    assert.equal(quarter.hip.twist, 7.5);
    assert.equal(quarter.knee.flexion, 82.5);
    assert.equal(quarter.knee.twist, 1);
  });
});
