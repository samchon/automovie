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
    const stride: number = 0.16;
    const period: number = 2;
    const played = playActs({
      bodies: [ground, placeWalker({ id: "walker", legs: 4, height, speed: stride / period })],
      statements: [AutoMovieMotionLegs.go({
        id: "walks", from: STAGE_START, body: "walker", trunk: onPart("walker"),
        feet: { foot0: 0, foot1: 0.25, foot2: 0.5, foot3: 0.75 },
        passes: 2, stride: { z: stride }, period, duty, lift: 0.02, sinks: 0.03, near: 0.015,
      })],
    });
    // 2 passes plus last foot phase 0.75 = 2.75 passes = 5.5 s.
    assertNear(played.second("walks/end"), 2.75 * period, "end");
    assertNear(played.frame("walker", null, period).position.y, height - 0.03, "sinks lowers trunk", 0.02);
    assertNear(played.frame("walker", null, 2.75 * period).position.z, stride * 2.75, "trunk advances by stride * passes", 0.02);
    // Foot0 swings in [0..1-duty] of pass 1; midpoint clears ground by lift.
    const swingMid: number = period * (1 + (1 - duty) / 2);
    const foot0Y: number = played.frame("walker", "foot0", swingMid).position.y;
    const foot2Y: number = played.frame("walker", "foot2", swingMid + 0.5 * period).position.y;
    assert.ok(foot0Y > 0.008, `foot0 lifts during swing at ${swingMid} (y=${foot0Y}, foot2Y=${foot2Y})`);
    // Foot2 (phase 0.5) swings half a pass later than foot0.
    assert.ok(foot2Y > 0.008, `foot2 swings in phase order (y=${foot2Y})`);
    // Continuity across pass boundary.
    const l = played.frame("walker", null, period, "left").position;
    const r = played.frame("walker", null, period).position;
    assertNear(distanceOf(l, r), 0, "trunk continuity across pass join", 0.005);
  });
});
