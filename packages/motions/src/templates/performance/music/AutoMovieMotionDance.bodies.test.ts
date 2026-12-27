import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionDance } from "./AutoMovieMotionDance";

useStageCompiler();

describe("Dancing of a person", (): void => {
  test("a lowered sway meets every statement and brings the hips to each side on its beat", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const played = playActs({
      bodies: [body], declarations: [declaration],
      statements: [AutoMovieMotionDance.sway({ id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, passes: 1, ends: "far", closes: 0.4, aside: 0.04, trails: 0.2, sinks: 0.02 })],
    });
    const missed = played.report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
    assert.deepEqual(missed, []);
    assertNear(played.second("dances/beat1"), 0.6, "beat1");
    assertNear(played.second("dances/up1"), 0.85, "up1");
    assertNear(played.second("dances/beat2"), 1.1, "beat2");
    assertNear(played.second("dances/stood"), 2.75, "stood");
    assert.ok(played.frame("a", null, 0.6).position.x > 0.01, "hips sway left on beat1");
    assert.ok(played.frame("a", null, 1.1).position.x < -0.01, "hips sway right on beat2");
  });

  test("steps to beats of the scene lift the foot, set its ball at its place and lower the hips", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const played = playActs({
      seconds: 1.8, bodies: [body], declarations: [declaration],
      statements: [AutoMovieMotionDance.steps({
        id: "dances", from: STAGE_START, body: "a", by: "scene", lift: 0.06, air: 0.3, closes: null,
        steps: [
          { name: "one", at: 0.8, side: "left", foot: { x: 0.25, z: 0.1 }, hips: { x: 0.12, z: 0.05 }, rises: -0.04, ball: true },
          { name: "two", at: 1.5, side: "right", foot: { x: 0.25, z: 0.25 }, rises: 0.02, air: 0.4 },
        ],
      })],
    });
    for (const [name, second] of [["off one", 0.5], ["mid one", 0.65], ["one", 0.8], ["off two", 1.1], ["mid two", 1.3], ["two", 1.5], ["end", 1.5]] as const) {
      assertNear(played.second(`dances/${name}`), second, name);
    }
    assert.ok(played.frame("a", "leftSole", 0.65).position.y > 0.03, "swing foot clears lift at mid one");
    assert.ok(played.frame("a", "leftToePads", 0.8).position.x > 0.2, "ball step places toes at scene x");
    assert.ok(played.frame("a", null, 0.8).position.y < played.frame("a", null, 0).position.y - 0.01, "negative rises lowers hips on step one");
    assertNear(distanceOf(played.frame("a", null, 0.8, "left").position, played.frame("a", null, 0.8).position), 0, "hip continuity at step join", 0.005);
  });

  test("a sway goes aside and down as far as it is asked to, without a jump at its beats", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const played = playActs({
      bodies: [body], declarations: [declaration],
      statements: [AutoMovieMotionDance.sway({
        id: "sways", from: STAGE_START, body: "a", opens: 0.8, seconds: 0.5, passes: 1, ends: "far", closes: 0.4, aside: 0.05, trails: 0.2, sinks: 0.04, free: ["leftToePads"],
      })],
    });
    assertNear(played.second("sways/still"), 0.4, "opens/2 sets still");
    assertNear(played.second("sways/beat1"), 0.8, "opens sets beat1");
    const restY: number = played.frame("a", null, 0).position.y;
    assert.ok(played.frame("a", null, 0.8).position.y < restY - 0.015, "sinks lowers hips on beat1");
    assert.ok(played.frame("a", null, 0.8).position.x > 0.02, "aside shifts hips left on odd beat");
    assert.ok(played.frame("a", null, 1.3).position.x < -0.02, "aside shifts hips right on even beat");
    for (const join of [0.8, 1.05, 1.3, 2.55]) {
      assertNear(distanceOf(played.frame("a", null, join, "left").position, played.frame("a", null, join).position), 0, `continuity at ${join}`, 0.005);
    }
  });
});
