import type { IAutoMovieMotionHumanRange } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareHumanRangeLimit } from "./prepareHumanRangeLimit";
import { readHumanRangeLimit } from "./readHumanRangeLimit";

describe("prepareHumanRangeLimit", () => {
  test("reads each motion's signed clinical endpoint of a ball joint", () => {
    // AAOS shoulder: 180 flexion, 60 extension, 180 abduction, 30 adduction,
    // 90 external and 90 internal rotation; the minimum ends are negative.
    const shoulder = prepareHumanRangeLimit("leftUpperArm");
    const cases: [IAutoMovieMotionHumanRange.Motion, number][] = [
      ["flexion", 180],
      ["extension", -60],
      ["abduction", 180],
      ["adduction", -30],
      ["external", 90],
      ["internal", -90],
    ];
    for (const [motion, expected] of cases) assert.equal(shoulder(motion), expected);
  });

  test("reads no limit for a bone without a range, a locked axis or a zero endpoint", () => {
    const hips = prepareHumanRangeLimit("hips");
    for (const motion of ["flexion", "abduction", "external"] as const)
      assert.equal(hips(motion), null);
    // The elbow has no abduction and does not hyperextend past neutral; the
    // forearm turns 90 degrees each way. The wrist has no axial turn.
    const elbow = prepareHumanRangeLimit("leftLowerArm");
    assert.equal(elbow("flexion"), 150);
    assert.equal(elbow("extension"), null);
    assert.equal(elbow("abduction"), null);
    assert.equal(elbow("adduction"), null);
    assert.equal(elbow("internal"), -90);
    const wrist = prepareHumanRangeLimit("leftHand");
    assert.equal(wrist("adduction"), -30);
    assert.equal(wrist("external"), null);
  });

  test("is the reader the named-joint query reads", () => {
    for (const [bone, motion] of [
      ["leftHand", "abduction"],
      ["rightUpperArm", "internal"],
      ["leftLowerArm", "extension"],
    ] as const)
      assert.equal(
        readHumanRangeLimit({ bone, motion }),
        prepareHumanRangeLimit(bone)(motion),
      );
    assert.equal(readHumanRangeLimit({ bone: "leftHand", motion: "abduction" }), 20);
  });
});
