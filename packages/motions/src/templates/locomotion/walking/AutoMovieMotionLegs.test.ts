import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionLegs } from "./AutoMovieMotionLegs";

useStageCompiler();

const ground = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 6 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });

describe("Legged gaits through the SDK", (): void => {
  test.each([false, true])("successive plants advance in the starting trunk frame (turned %s)", (turned): void => {
    const walker = placeWalker({ id: "carrier", legs: 4, height: 0.52, speed: 0.08 });
    const start = walker.start!;
    const { played, errors } = drawActs({
      bodies: [ground, turned ? {
        ...walker,
        start: {
          ...start,
          place: { ...start.place, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
          velocity: { linear: { x: 0.08, y: 0, z: 0 } },
        },
      } : walker],
      statements: [AutoMovieMotionLegs.go({
        id: "crossing", from: STAGE_START, body: "carrier", trunk: onPart("carrier"),
        feet: { foot0: 0, foot1: 0.25, foot2: 0.5, foot3: 0.75 },
        passes: 2, stride: { z: 0.16 }, period: 2, duty: 0.75, lift: 0.02, sinks: 0.03, near: 0.015,
      })],
    });
    // Foot zero bears from 0.5 to 2 s, then from 2.5 to 4 s.
    const first = played.frame("carrier", "foot0", 1.25).position;
    const next = played.frame("carrier", "foot0", 3.25).position;
    assertNear(next.x - first.x, turned ? 0.16 : 0, "stride along world X");
    assertNear(next.z - first.z, turned ? 0 : 0.16, "stride along world Z");
    for (const [at, planted] of [[0.5, first], [2.5, next]] as const)
      assertNear(distanceOf(played.frame("carrier", "foot0", at).position, planted), 0, "no slide after landing");
    assert.deepEqual(errors, []);
  });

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
