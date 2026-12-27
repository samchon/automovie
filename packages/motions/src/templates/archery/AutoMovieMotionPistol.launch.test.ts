import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { KICK, SHUT, START, armed, tracePistol } from "../../internal/test/staging/armedPistol";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionPistol } from "./AutoMovieMotionPistol";

useStageCompiler();

describe("A pistol in both hands of a person", (): void => {
  test("sends its shot off at the launch, kicks away and comes back on the mark", (): void => {
    const { bodies, declarations } = armed();
    const { start: _bulletStart, ...bullet } = placeBox({ id: "bullet", half: { x: 0.004, y: 0.004, z: 0.008 }, mass: 0.008, at: ORIGIN });
    const played = playActs({
      seconds: 2, gravity: 0, bodies: [...bodies, bullet], declarations,
      statements: [
        AutoMovieMotionPistol.fire({
          ...START, id: "fires", side: "right", travel: 0.012, lock: 0.02, breaks: 0.3, recovers: 0.32, stays: 0.1,
          trigger: { meets: 0.1, releases: 0.15 }, kick: KICK,
          shots: [{
            grip: {
              a: shifted(onPart("gun", "mouth"), { y: -0.008 }), b: onPart("bullet", "middle"), lead: 1,
              hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
              end: { over: 0, speed: 20, speedTolerance: 0.5 },
            },
            thing: onPart("bullet", "middle"),
            leaves: null,
          }],
        }),
        SHUT,
      ],
    }, tracePistol);
    const shown: number = played.second("fires/shown");
    const brk: number = played.second("fires/break");
    const launch: number = played.second("fires/launch");
    const end: number = played.second("fires/end");
    assertNear(shown, 0.6, "shown");
    assertNear(brk, 0.9, "break");
    assertNear(launch, 0.92, "launch");
    assert.ok(end > launch + (KICK.rises as number), "end follows recoil recovery");
    const atBreak = played.frame("gun", "sight", brk).position;
    const atPeak = played.frame("gun", "sight", launch + (KICK.rises as number)).position;
    const atEnd = played.frame("gun", "sight", end).position;
    assert.ok(distanceOf(atPeak, atBreak) > 0.005, "pistol kicks away from aimed mark at recoil peak");
    assertNear(distanceOf(atEnd, atBreak), 0, "pistol returns on the mark at end", 0.015);
    assert.ok(played.frame("bullet", "middle", launch + 0.1).position.z > played.frame("bullet", "middle", launch).position.z + 1.5, "shot leaves muzzle after launch");
  });
});
