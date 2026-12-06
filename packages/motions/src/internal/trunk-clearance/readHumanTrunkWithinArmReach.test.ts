import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanTrunkWithinArmReach } from "./readHumanTrunkWithinArmReach";

describe("readHumanTrunkWithinArmReach", () => {
  const context = { body: { measure: { upperArm: 0.3, forearm: 0.4 } } } as IAutoMovieMotionHumanActionContext;

  test("takes a share of the whole arm's length", () => {
    assert.ok(nclose(readHumanTrunkWithinArmReach(context, { type: "share", share: 0.5 }), 0.35, 1e-15));
  });

  test("reaches the whole arm straight and the links' Pythagorean sum at a right-angled elbow", () => {
    assert.ok(nclose(readHumanTrunkWithinArmReach(context, { type: "bend", least: 0 }), 0.7, 1e-15));
    // A 3-4-5 triangle: links 0.3 and 0.4 at a right angle leave 0.5 between their ends.
    assert.ok(nclose(readHumanTrunkWithinArmReach(context, { type: "bend", least: 90 }), 0.5, 1e-15));
  });

  test("folds the hand onto the shoulder's side of the elbow at full flexion", () => {
    assert.ok(nclose(readHumanTrunkWithinArmReach(context, { type: "bend", least: 180 }), 0.1, 1e-12));
  });
});
