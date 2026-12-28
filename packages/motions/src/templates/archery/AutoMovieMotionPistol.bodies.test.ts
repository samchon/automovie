import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { KICK, SHUT, START, armed, onBoth, tracePistol } from "../../internal/test/staging/armedPistol";
import { assertMirrored } from "../../internal/test/staging/assertMirrored";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { limbsOf } from "../../internal/whole-body/limbsOf";
import { sized } from "../../internal/whole-body/sized";
import { AutoMovieMotionPistol } from "./AutoMovieMotionPistol";

useStageCompiler();

describe("A pistol in both hands of a person", (): void => {
  test.each(["aim", "lowReady"] as const)("is carried in %s by either hand, one the mirror image of the other", (how): void => {
    const carriage: AutoMovieMotionPistol.Carriage = how === "aim" ? "aim" : AutoMovieMotionPistol.READY_CARRIAGES[how];
    assertMirrored(onBoth((side) => AutoMovieMotionPistol.carry({ ...START, id: "raises", side, how: carriage })), [["raises/shown", "gun", () => "sight"]]);
  });

  test("is fired by either hand and comes back on the mark, one the mirror image of the other", (): void => {
    assertMirrored(onBoth((side) => AutoMovieMotionPistol.fire({
      ...START, id: "fires", side, travel: 0.012, lock: 0.01, breaks: 0.3, recovers: 0.32, stays: 0.1, trigger: { meets: 0.1, releases: 0.15 }, kick: KICK, shots: [],
    })), [["fires/break", "gun", () => "sight"], ["fires/end", "gun", () => "sight"]]);
  });

  test.each(["wrist", "palm"] as const)("is raised as far before the eye as it is asked to, on the line to the mark, reach to %s", (end): void => {
    // The straight arm at rest goes on beyond the wrist to the centre of the palm.
    const reach = end === "wrist"
      ? sized.of({ body: "a", from: "rightUpperArm", to: "rightHand" }, 0.72)
      : limbsOf("a").arm(0.72);
    const played = playActs({
      seconds: 1.5, ...armed(),
      statements: [
        AutoMovieMotionPistol.carry({ ...START, id: "raises", side: "right", how: "aim", toward: worldAt({ x: 0.2, y: 1.5, z: 5 }), reach, arrives: 0.5 }),
        SHUT,
      ],
    }, tracePistol);
    assertNear(played.second("raises/shown"), 0.5, "arrives sets shown");
    assertNear(played.second("raises/end"), 0.5, "end equals shown");
    const eye = played.frame("a", "rightEye", 0.5).position;
    const sight = played.frame("gun", "sight", 0.5).position;
    const arm = distanceOf(played.frame("a", "rightUpperArm", 0).position, played.frame("a", "rightLowerArm", 0).position)
      + distanceOf(played.frame("a", "rightLowerArm", 0).position, played.frame("a", "rightHand", 0).position)
      + (end === "wrist" ? 0 : distanceOf(played.frame("a", "rightHand", 0).position, played.frame("a", "rightPalm", 0).position));
    // The aim is anchored at the eye as the act begins. The eyes may
    // move while raising the pistol, so use the original line here.
    const from = played.frame("a", "rightEye", 0).position;
    const mark = { x: 0.2, y: 1.5, z: 5 };
    const share = 0.72 * arm / distanceOf(from, mark);
    const target = {
      x: from.x + share * (mark.x - from.x),
      y: from.y + share * (mark.y - from.y),
      z: from.z + share * (mark.z - from.z),
    };
    const detail = () => JSON.stringify({
      eye, from, mark, sight, target, arm, before: distanceOf(from, sight), offset: distanceOf(sight, target),
      answers: played.report.statements.flatMap(({ statement, answers }) =>
        statement.path.includes("sights") ? [{ path: statement.path, answers }] : []),
    });
    assertNear(distanceOf(eye, sight), 0.72 * arm, () => "sight distance matches reach from eye " + detail(), 0.04);
    assert.ok(sight.z > eye.z + 0.25, "sight lies ahead along line toward mark");
    assertNear(distanceOf(sight, target), 0, () => "sight on the stated line at the requested reach " + detail(), 0.04);
  });
});
