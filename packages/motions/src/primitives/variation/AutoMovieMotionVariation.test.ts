import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { during } from "../../internal/statement/during";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { compileActs } from "../../internal/test/staging/compileActs";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { betweenSkill } from "../../internal/variation/betweenSkill";
import { drawnOff } from "../../internal/variation/drawnOff";
import { AutoMovieMotionReach } from "../target/AutoMovieMotionReach";
import { AutoMovieMotionVariation } from "./AutoMovieMotionVariation";

useStageCompiler();

describe("Deviations of a body and of an occasion", (): void => {
  test("both together have the stated variance", (): void => {
    const variance = [drawnOff(0.03, 0.3, "body", "miss", 2), drawnOff(0.03, 0.7, "occurrence", "miss", 2)].reduce((sum: number, drawn) => {
      assert.ok(typeof drawn === "object" && drawn.type === "drawn" && drawn.law === "normal");
      assert.equal(drawn.most, 2 * drawn.deviation);
      return sum + drawn.deviation ** 2;
    }, 0);
    assert.ok(Math.abs(variance - 0.03 ** 2) < 1e-12);
    assert.equal(drawnOff(0.03, 0, "body", "miss", 2), 0);
    const wide = drawnOff(0.03, 1, "body", "miss", 3);
    assert.ok(typeof wide === "object" && wide.type === "drawn" && wide.law === "normal");
    assert.ok(typeof wide.most === "number" && Math.abs(wide.most - 3 * wide.deviation) < 1e-12);
  });

  test("a place is missed along the stated axes alone", (): void => {
    const missed = AutoMovieMotionVariation.offPlace({ target: { type: "world" }, by: { x: 0.01, z: 0.02 }, habit: 0.5, key: "mark", cut: 2 });
    assert.ok(missed.type === "offset" && missed.from.type === "offset");
    assert.deepEqual(missed.shift, { x: drawnOff(0.01, 0.5, "occurrence", "mark x", 2), z: drawnOff(0.02, 0.5, "occurrence", "mark z", 2) });
    assert.deepEqual(missed.from.shift, { x: drawnOff(0.01, 0.5, "body", "mark x", 2), z: drawnOff(0.02, 0.5, "body", "mark z", 2) });
    assert.deepEqual(missed.from.from, { type: "world" });
  });

  test("a moment follows the plan through its habit", (): void => {
    const [habit, moment] = AutoMovieMotionVariation.offMoment({ id: "late", planned: at("planned"), by: 0.02, habit: 0.5, key: "beat", cut: 2 });
    assert.deepEqual(habit.bounds?.map(({ after }) => after), [at("planned")]);
    assert.deepEqual([moment.id, moment.bounds?.map(({ after }) => after)], ["late", [at(habit.id)]]);
    // One draw is both bounds, so the moment is exact.
    for (const { bounds } of [habit, moment]) for (const { least, most } of bounds ?? []) assert.deepEqual(least, most);
  });

  test("two sets are mixed evenly", (): void => {
    const [one, other] = [{ place: 0.02, time: 0.05 }, { place: 0.01, time: 0.01 }];
    assert.deepEqual([betweenSkill(one, other, 0), betweenSkill(one, other, 1)], [one, other]);
    const middle = betweenSkill(one, other, 0.5);
    assert.ok(Math.abs(middle.place - 0.015) < 1e-12 && Math.abs(middle.time - 0.03) < 1e-12);
  });

  test("offPlace plays cut, habit 0 vs 1, and absent axes through the public SDK", (): void => {
    const base = { x: 0, y: 0.85, z: 0.65 };
    const playWith = (habit: number, cut: number) => playActs({
      seconds: 2.2,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        AutoMovieMotionReach.through({
          id: "shows", from: STAGE_START, targets: [
            { end: onPart("arm", "tip"), target: AutoMovieMotionVariation.offPlace({ target: worldAt(base), by: { x: 0.03, z: 0.03 }, habit, key: "mark", cut }), arrives: 0.8, stance: UNSTATED },
            { end: onPart("arm", "tip"), target: AutoMovieMotionVariation.offPlace({ target: worldAt(base), by: { x: 0.03, z: 0.03 }, habit, key: "mark", cut }), arrives: 0.8, stance: UNSTATED },
          ],
        }),
        AutoMovieMotionVariation.manner({ id: "m", body: "arm", during: during(STAGE_START, null), of: ["shows"], seed: 7 }),
      ],
    });
    const pureHabit = playWith(1, 1.5);
    const p1 = pureHabit.frame("arm", "tip", 0.8).position;
    const p2 = pureHabit.frame("arm", "tip", 1.6).position;
    // Absent `y` axis is met exactly; cut bounds x and z misses within cut * deviation; habit = 1 repeats identically.
    assertNear(p1.y, base.y, "absent y axis met exactly at 0.8");
    assertNear(p2.y, base.y, "absent y axis met exactly at 1.6");
    assert.ok(Math.abs(p1.x - base.x) <= 1.5 * 0.03 + 0.002, "x within cut");
    assert.ok(Math.abs(p1.z - base.z) <= 1.5 * 0.03 + 0.002, "z within cut");
    assertNear(p1.x, p2.x, "habit: 1 repeats identical x offset", 0.003);
    assertNear(p1.z, p2.z, "habit: 1 repeats identical z offset", 0.003);

    const pureChance = playWith(0, 2);
    const c1 = pureChance.frame("arm", "tip", 0.8).position;
    const c2 = pureChance.frame("arm", "tip", 1.6).position;
    assert.ok(Math.hypot(c1.x - c2.x, c1.z - c2.z) > 0.001, "habit: 0 varies across occurrences");
  });

  test("offMoment plays cut and habit 0 vs 1 through the public SDK", (): void => {
    const run = (habit: number, cut: number) => playActs({
      seconds: 2.5,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        after("plan1", STAGE_START, 0.8),
        after("plan2", STAGE_START, 1.6),
        ...AutoMovieMotionVariation.offMoment({ id: "m1", planned: at("plan1"), by: 0.05, habit, key: "beat", cut }),
        ...AutoMovieMotionVariation.offMoment({ id: "m2", planned: at("plan2"), by: 0.05, habit, key: "beat", cut }),
        AutoMovieMotionVariation.manner({ id: "m", body: "arm", during: during(STAGE_START, null), of: ["m1 by habit", "m1", "m2 by habit", "m2"], seed: 11 }),
      ],
    });
    const byHabit = run(1, 1.5);
    const d1 = byHabit.second("m1") - 0.8;
    const d2 = byHabit.second("m2") - 1.6;
    assert.ok(Math.abs(d1) <= 1.5 * 0.05 + 0.002, "moment offset bounded by cut");
    assertNear(d1, d2, "habit: 1 yields identical timing offset across occurrences", 0.002);

    const byChance = run(0, 2);
    assert.ok(Math.abs((byChance.second("m1") - 0.8) - (byChance.second("m2") - 1.6)) > 0.001, "habit: 0 draws different offsets");
  });

  test("manner varies with seed, respects finite during and of scope, and reports unknown ids", (): void => {
    const base = { x: 0, y: 0.85, z: 0.65 };
    const runSeed = (seed: number) => playActs({
      seconds: 2.5,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        after("pIn", STAGE_START, 0.7),
        after("pOther", STAGE_START, 0.8),
        ...AutoMovieMotionVariation.offMoment({ id: "inScope", planned: at("pIn"), by: 0.05, habit: 0, key: "k", cut: 2 }),
        ...AutoMovieMotionVariation.offMoment({ id: "unlisted", planned: at("pOther"), by: 0.05, habit: 0, key: "k", cut: 2 }),
        after("windowEnd", at("inScope"), 0.3),
        AutoMovieMotionReach.bring({
          id: "afterDuring", from: { type: "instant", id: "windowEnd", offset: 0.1 },
          end: onPart("arm", "tip"),
          target: AutoMovieMotionVariation.offPlace({ target: worldAt(base), by: { x: 0.04, z: 0.04 }, habit: 0, key: "p", cut: 2 }),
          arrives: 0.6, stance: UNSTATED,
        }),
        AutoMovieMotionVariation.manner({ id: "m", body: "arm", during: during(STAGE_START, at("windowEnd")), of: ["inScope by habit", "inScope", "afterDuring"], seed }),
      ],
    });
    const s7 = runSeed(7);
    const s19 = runSeed(19);
    assert.ok(Math.abs(s7.second("inScope") - s19.second("inScope")) > 0.001, "different seeds draw differently");
    const afterPos = s7.frame("arm", "tip", s7.second("afterDuring/arrival")).position;
    assertNear(afterPos.x, base.x, "act outside finite during is not drawn along x");
    assertNear(afterPos.z, base.z, "act outside finite during is not drawn along z");
    assertNear(s7.second("unlisted"), 0.8, "id absent from of is not drawn");

    const unknown = compileActs({
      seconds: 1,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionVariation.manner({ id: "bad", body: "arm", during: during(STAGE_START, null), of: ["doesNotExist"], seed: 3 })],
    });
    assert.ok(!unknown.success && unknown.errors.length > 0, "unknown id in manner.of must report a finding");
  });
});
