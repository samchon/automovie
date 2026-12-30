import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { KICK, SHUT, START, armed, onBoth, tracePistol } from "../../internal/test/staging/armedPistol";
import { assertActJoins } from "../../internal/test/staging/assertActJoins";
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
    const played = onBoth((side) => AutoMovieMotionPistol.carry({ ...START, id: "raises", side, how: carriage }));
    assertMirrored(played, [["raises/shown", "gun", () => "sight"]]);
    for (const one of [played.left, played.right]) {
      assertActJoins(one, "a", ["leftPalm", "rightPalm"], ["raises/shown"]);
      assertActJoins(one, "gun", ["grip", "sight"], ["raises/shown"]);
    }
  });

  test.each(["aim", "lowReady"] as const)("the stated stand locates the sight through a delayed %s raise", (how) => {
    const ready = AutoMovieMotionPistol.READY_CARRIAGES.lowReady;
    const played = playActs({
      seconds: 1.5, ...armed(),
      statements: [
        AutoMovieMotionPistol.carry({
          ...START, id: "raises", side: "right", how: how === "aim" ? "aim" : ready,
          stood: START.from, from: { ...START.from, offset: 0.2 }, reach: 0.45,
        }),
        SHUT,
      ],
    }, tracePistol);
    assertNear(played.second("raises/shown"), 0.8, "raise after the stand");
    const origin = played.frame("a", null, 0).position;
    const eye = played.frame("a", "rightEye", 0).position;
    const leg = Math.sqrt(0.09 * 0.09 + 0.9 * 0.9 + 0.03 * 0.03) * 1755.8 / 1695;
    const expected = how === "aim" ? { ...eye, z: eye.z + 0.45 } : {
      x: origin.x - ready.out * leg, y: origin.y + ready.up * leg, z: origin.z + ready.ahead * leg,
    };
    assertActJoins(played, "gun", ["grip", "sight"], ["raises/shown"]);
    for (const side of ["left", "right"] as const)
      assertNear(distanceOf(played.frame("gun", "sight", 0.8, side).position, expected), 0, "sight from the stated stand", 0.001);
  });

  test("is fired by either hand and comes back on the mark, one the mirror image of the other", (): void => {
    const played = onBoth((side) => AutoMovieMotionPistol.fire({
      ...START, id: "fires", side, travel: 0.012, lock: 0.01, breaks: 0.3, recovers: 0.32, stays: 0.1, trigger: { meets: 0.1, releases: 0.15 }, kick: KICK, shots: [],
    }));
    assertMirrored(played, [["fires/break", "gun", () => "sight"], ["fires/end", "gun", () => "sight"]]);
    const names = ["fires/shown", "fires/break", "fires/launch", "fires/end"];
    for (const one of [played.left, played.right]) {
      assertActJoins(one, "a", ["leftPalm", "rightPalm"], names);
      assertActJoins(one, "gun", ["grip", "sight"], names);
      for (const [name, second] of [["shown", 0.6], ["break", 0.9], ["launch", 0.91], ["end", 1.23]] as const)
        assertNear(one.second("fires/" + name), second, name, 0.001);
      const sight = one.frame("gun", "sight", 0.6).position;
      assert.ok(distanceOf(one.frame("gun", "sight", 0.96).position, sight) > 0.001, "the shot displaces the sight");
      assertNear(distanceOf(one.frame("gun", "sight", 1.23).position, sight), 0, "the sight recovers", 0.001);
    }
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
