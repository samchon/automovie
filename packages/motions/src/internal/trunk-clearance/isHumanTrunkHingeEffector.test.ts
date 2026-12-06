import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isHumanTrunkHingeEffector } from "./isHumanTrunkHingeEffector";

describe("isHumanTrunkHingeEffector", () => {
  test("carries a surface point for the head, chest and back only", () => {
    for (const type of ["head", "chest", "back"] as const) assert.equal(isHumanTrunkHingeEffector(type), true);
    for (const type of ["hand", "held", "foot", "pelvis"] as const) assert.equal(isHumanTrunkHingeEffector(type), false);
  });
});
