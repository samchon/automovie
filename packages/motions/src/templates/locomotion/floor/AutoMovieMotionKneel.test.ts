import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { kneelWays } from "../../../internal/whole-body/kneelWays";
import { AutoMovieMotionKneel } from "./AutoMovieMotionKneel";

useStageCompiler();

describe("Crouching and kneeling through the SDK", (): void => {
  test.each(["both", "heels"] as const)("plants the second foot before releasing the first knee from %s", (on): void => {
    const { kneel } = kneelWays({ body: "a", stood: STAGE_START, act: "kneels", ground: onPart("ground", "top") });
    const { contacts, positions } = kneel({
      side: "right", on, rises: true,
      seconds: { step: 0.4, lower: 0.5, settle: 0.3, hold: 0 },
    });
    const beats = positions.map(({ name }) => name);
    assert.deepEqual(beats.slice(beats.indexOf("settled")), ["settled", "shiftsUp", "passesUp", "plants", "up", "returns", "home", "rest"]);
    const spans = (frame: string) => contacts
      .filter(({ b }) => b.type === "body" && b.frame === frame)
      .map(({ from, to }) => [from, to]);
    assert.deepEqual(spans("rightKnee"), [["down", "plants"]]);
    assert.deepEqual(spans("leftKnee"), [["second", "shiftsUp"]]);
    assert.deepEqual(spans("leftHeel"), [["begin", "shifts"], ["plants", null]]);
    assert.deepEqual(spans("leftToePads"), [["begin", "shifts"], ["second", "shiftsUp"], ["plants", null]]);
    assert.deepEqual(spans("rightHeel"), [["begin", "load"], ["home", null]]);
  });

  test("crouch covers rises: null, holds: 0, braced true vs false, ground, and join continuity", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const stayDown = playActs({
      bodies: [GROUND, body], declarations: [declaration],
      statements: [AutoMovieMotionKneel.crouch({
        id: "crouches", from: STAGE_START, body: "a", ground: onPart("ground", "top"), low: "half", braced: true,
        seconds: { lowers: 0.6, holds: 0, rises: null },
      })],
    });
    assertNear(stayDown.second("crouches/still"), 0.3, "still");
    assertNear(stayDown.second("crouches/lowest"), 0.9, "lowest");
    assertNear(stayDown.second("crouches/end"), 0.9, "holds: 0 and rises: null ends at lowest");
    const bracedPalm = stayDown.frame("a", "rightPalm", 0.9).position;
    const bracedThigh = stayDown.frame("a", "rightThighFront", 0.9).position;

    const unbraced = playActs({
      bodies: [GROUND, body], declarations: [declaration],
      statements: [AutoMovieMotionKneel.crouch({
        id: "crouches", from: STAGE_START, body: "a", ground: onPart("ground", "top"), low: "half", braced: false,
        seconds: { lowers: 0.6, holds: 0.3, rises: 0.6 },
      })],
    });
    assertNear(unbraced.second("crouches/kept"), 1.2, "kept");
    assertNear(unbraced.second("crouches/stood"), 1.8, "stood");
    const unbracedPalm = unbraced.frame("a", "rightPalm", 0.9).position;
    const unbracedThigh = unbraced.frame("a", "rightThighFront", 0.9).position;
    assert.ok(distanceOf(bracedPalm, bracedThigh) < distanceOf(unbracedPalm, unbracedThigh) + 0.05, "braced places palm closer to thigh than unbraced");
    const l = unbraced.frame("a", null, 0.9, "left").position;
    const r = unbraced.frame("a", null, 0.9).position;
    assertNear(distanceOf(l, r), 0, "crouch join continuity", 0.005);
  });

  test("kneel covers leans, braced, rises on both knees, knee order, and continuity", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const playKneel = (leans: number, braced: boolean) => playActs({
      bodies: [GROUND, body], declarations: [declaration],
      statements: [AutoMovieMotionKneel.kneel({
        id: "kneels", from: STAGE_START, body: "a", ground: onPart("ground", "top"), side: "right", on: "both", leans, braced, rises: true,
        seconds: { step: 0.4, lower: 0.5, settle: 0.3, hold: 0.3 },
      })],
    });
    const upright = playKneel(0, true);
    const leaning = playKneel(25, false);
    const down: number = upright.second("kneels/down");
    const second: number = upright.second("kneels/second");
    const settled: number = upright.second("kneels/settled");
    const kept: number = upright.second("kneels/kept");
    const rest: number = upright.second("kneels/rest");
    assert.ok(down < second && second < settled && settled < kept && kept < rest, "first knee -> second knee -> settled -> kept -> rest order");
    assertNear(upright.frame("a", "rightKnee", down).position.y, 0, "first knee bears at down", 0.04);
    assertNear(upright.frame("a", "leftKnee", second).position.y, 0, "second knee bears at second", 0.04);
    assert.ok(leaning.frame("a", "chest", settled).position.z > upright.frame("a", "chest", settled).position.z + 0.03, "leans brings chest forward on both knees");
    assertNear(upright.frame("a", null, rest).position.y, upright.frame("a", null, 0).position.y, "rises returns to standing height", 0.04);
    const l = upright.frame("a", null, settled, "left").position;
    const r = upright.frame("a", null, settled).position;
    assertNear(distanceOf(l, r), 0, "kneel join continuity", 0.005);
  });
});
