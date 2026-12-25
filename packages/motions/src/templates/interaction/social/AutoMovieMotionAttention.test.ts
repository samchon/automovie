import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionAttention } from "./AutoMovieMotionAttention";

useStageCompiler();

describe("Eyes and head attention through the SDK", (): void => {
  test("eyes covers arrives, lasts, approach, rank, moving target, and out-of-range finding", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const moving = placeBox({ id: "ball", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 0.2, at: { x: -0.3, y: 1.5, z: 2 }, velocity: { x: 0.4, y: 0, z: 0 } });
    const played = playActs({
      seconds: 1.6, gravity: 0, bodies: [{ ...body, fixed: true }, moving], declarations: [declaration],
      statements: [
        AutoMovieMotionAttention.eyes({
          id: "low", from: STAGE_START, body: "a", toward: worldAt({ x: -1, y: 1.5, z: 2 }),
          arrives: 0.3, lasts: 1, rank: 1200,
        }),
        AutoMovieMotionAttention.eyes({
          id: "high", from: STAGE_START, body: "a", toward: onPart("ball", "middle"),
          arrives: 0.3, lasts: 1, approach: { pace: { type: "eased", peak: 0.4 } }, rank: 900,
        }),
      ],
    });
    assertNear(played.second("high/arrival"), 0.3, "arrives");
    assertNear(played.second("high/end"), 1.3, "lasts");
    // Moving target crosses from x = -0.18 at 0.3 s to x = +0.22 at 1.3 s; eye twist follows it across.
    assert.ok(played.value("a", "rightEye", 1.3, "twist") !== played.value("a", "rightEye", 0.3, "twist"), "eyes track moving target");

    // Target directly behind head exceeds eye joint range -> reports a finding.
    const behind = drawActs({
      seconds: 0.8, bodies: [{ ...body, fixed: true }], declarations: [declaration],
      statements: [AutoMovieMotionAttention.eyes({ id: "behind", from: STAGE_START, body: "a", toward: worldAt({ x: 0, y: 1.5, z: -2 }), arrives: 0.3, lasts: 0.3 })],
    });
    assert.ok(behind.errors.length > 0 || behind.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "target behind eyes must report a finding");
  });

  test("attend covers eyes arriving before head, follows, lasts: 0, approach, rank, and carrier trail", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const target = worldAt({ x: 1.5, y: 1.5, z: 1.0 });
    const played = playActs({
      seconds: 1.6, bodies: [{ ...body, fixed: true }], declarations: [declaration],
      statements: [
        AutoMovieMotionAttention.attend({
          id: "low", from: STAGE_START, body: "a", toward: worldAt({ x: -1.5, y: 1.5, z: 1.0 }),
          arrives: 0.25, follows: 0.25, lasts: 0.5, rank: 1200,
        }),
        AutoMovieMotionAttention.attend({
          id: "attends", from: STAGE_START, body: "a", toward: target,
          arrives: 0.25, follows: 0.25, lasts: 0.5, approach: { pace: { type: "eased", peak: 0.4 } }, rank: 900,
          carrier: { delay: 0.1, factor: 0.4, ramp: 0.05, part: "chest" },
        }),
      ],
    });
    assertNear(played.second("attends/arrival"), 0.25, "eyes arrive first");
    assertNear(played.second("attends/turned"), 0.5, "head follows after follows");
    assertNear(played.second("attends/end"), 1.0, "end");
    assert.ok(played.second("attends/arrival") < played.second("attends/turned"), "eyes arrive before head");
    assert.ok(Math.abs(played.value("a", "head", 0.5, "twist") + played.value("a", "neck", 0.5, "twist")) > 20, "head and neck turn toward stronger-rank target");
    assert.ok(Math.max(...[0.2, 0.3, 0.4, 0.5].map((t) => Math.abs(played.value("a", "chest", t, "twist")))) > 0.5, "carrier trails head twist");

    // lasts: 0 ends immediately at turned.
    const passing = playActs({
      seconds: 1, bodies: [{ ...body, fixed: true }], declarations: [declaration],
      statements: [AutoMovieMotionAttention.attend({ id: "glances", from: STAGE_START, body: "a", toward: target, arrives: 0.2, follows: 0.2, lasts: 0 })],
    });
    assertNear(passing.second("glances/turned"), 0.4, "turned");
    assertNear(passing.second("glances/end"), 0.4, "lasts: 0 ends at turned");
  });
});
