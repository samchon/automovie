import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionLegs } from "./AutoMovieMotionLegs";

useStageCompiler();

const ground = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 6 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });

describe("Legged gaits through the SDK", (): void => {
  test.each([0.55, 0.75])("go covers duty=%d, sinks, near, lift, step order, and continuity", (duty): void => {
    const height: number = 0.52;
    const stride: number = 0.24;
    const played = playActs({
      seconds: 3.5,
      bodies: [ground, placeWalker({ id: "walker", legs: 4, height, speed: stride })],
      statements: [AutoMovieMotionLegs.go({
        id: "walks", from: STAGE_START, body: "walker", trunk: onPart("walker"),
        feet: { foot0: 0, foot1: 0.25, foot2: 0.5, foot3: 0.75 },
        passes: 2, stride: { z: stride }, period: 1, duty, lift: 0.04, sinks: 0.03, near: 0.015,
      })],
    });
    // 2 passes plus last foot phase 0.75 = 2.75 s.
    assertNear(played.second("walks/end"), 2.75, "end");
    assertNear(played.frame("walker", null, 1.0).position.y, height - 0.03, "sinks lowers trunk", 0.02);
    assertNear(played.frame("walker", null, 2.75).position.z, stride * 2.75, "trunk advances by stride * passes", 0.02);
    // Foot0 swings in [0..1-duty] of pass 1 (t in [1, 1 + (1-duty)]); midpoint clears ground by lift.
    const swingMid: number = 1 + (1 - duty) / 2;
    assert.ok(played.frame("walker", "foot0", swingMid).position.y > 0.015, `foot0 lifts during swing at ${swingMid}`);
    // Foot2 (phase 0.5) swings half a pass later than foot0.
    assert.ok(played.frame("walker", "foot2", swingMid + 0.5).position.y > 0.015, "foot2 swings in phase order");
    // Continuity across pass boundary.
    const l = played.frame("walker", null, 1, "left").position;
    const r = played.frame("walker", null, 1).position;
    assertNear(distanceOf(l, r), 0, "trunk continuity across pass join", 0.005);
  });
});
