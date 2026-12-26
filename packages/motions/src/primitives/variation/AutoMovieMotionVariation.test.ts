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
import { AutoMovieMotionReach } from "../target/AutoMovieMotionReach";
import { AutoMovieMotionVariation } from "./AutoMovieMotionVariation";

useStageCompiler();

describe("Deviations of a body and of an occasion", (): void => {
  const NARROW = { deviation: 0.01, most: 0.02 } as const;
  const WIDE = { deviation: 0.02, most: 0.06 } as const;

  test("a place is missed along the stated axes alone, by habit and by chance as each is stated", (): void => {
    const missed = AutoMovieMotionVariation.offPlace({ target: { type: "world" }, habit: { x: NARROW }, chance: { x: WIDE, z: NARROW }, key: "mark" });
    assert.ok(missed.type === "offset" && missed.from.type === "offset");
    const drawn = { type: "drawn", law: "normal", mean: 0 } as const;
    assert.deepEqual(missed.from.shift, { x: { ...drawn, ...NARROW, per: "body", key: "mark x" } });
    assert.deepEqual(missed.shift, { x: { ...drawn, ...WIDE, per: "occurrence", key: "mark x" }, z: { ...drawn, ...NARROW, per: "occurrence", key: "mark z" } });
    assert.deepEqual(missed.from.from, { type: "world" });
  });

  test("a moment follows the plan through its habit, and only what is stated is drawn", (): void => {
    const drawsOf = (stated: Pick<AutoMovieMotionVariation.IOffMoment, "habit" | "chance">) => {
      const [habit, moment] = AutoMovieMotionVariation.offMoment({ id: "late", planned: at("planned"), key: "beat", ...stated });
      assert.deepEqual(habit.bounds?.map(({ after }) => after), [at("planned")]);
      assert.deepEqual([moment.id, moment.bounds?.map(({ after }) => after)], ["late", [at(habit.id)]]);
      return [habit, moment].flatMap(({ bounds = [] }) => bounds.map(({ least, most }) => {
        // One draw is both bounds, so the moment is exact.
        assert.deepEqual(least, most);
        return typeof least === "object" && least.type === "drawn" ? least.per : least;
      }));
    };
    assert.deepEqual(drawsOf({ habit: NARROW, chance: WIDE }), ["body", "occurrence"]);
    assert.deepEqual(drawsOf({ habit: NARROW }), ["body", 0]);
    assert.deepEqual(drawsOf({ chance: WIDE }), [0, "occurrence"]);
  });

  test("offPlace plays its greatest miss, habit and chance, and absent axes through the public SDK", (): void => {
    const base = { x: 0, y: 0.85, z: 0.65 };
    const playWith = (by: "habit" | "chance", miss: AutoMovieMotionVariation.ISpreadPlace) => playActs({
      seconds: 2.2,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        AutoMovieMotionReach.through({
          id: "shows", from: STAGE_START, targets: [
            { end: onPart("arm", "tip"), target: AutoMovieMotionVariation.offPlace({ target: worldAt(base), [by]: miss, key: "mark" }), arrives: 0.8, stance: UNSTATED },
            { end: onPart("arm", "tip"), target: AutoMovieMotionVariation.offPlace({ target: worldAt(base), [by]: miss, key: "mark" }), arrives: 0.8, stance: UNSTATED },
          ],
        }),
        AutoMovieMotionVariation.manner({ id: "m", body: "arm", during: during(STAGE_START, null), of: ["shows"], seed: 7 }),
      ],
    });
    const spread = { deviation: 0.03, most: 0.045 } as const;
    const pureHabit = playWith("habit", { x: spread, z: spread });
    const p1 = pureHabit.frame("arm", "tip", 0.8).position;
    const p2 = pureHabit.frame("arm", "tip", 1.6).position;
    assertNear(p1.y, base.y, "absent y axis met exactly at 0.8");
    assertNear(p2.y, base.y, "absent y axis met exactly at 1.6");
    assert.ok(Math.abs(p1.x - base.x) <= spread.most + 0.002, "x within the greatest miss");
    assert.ok(Math.abs(p1.z - base.z) <= spread.most + 0.002, "z within the greatest miss");
    assertNear(p1.x, p2.x, "habit repeats identical x offset", 0.003);
    assertNear(p1.z, p2.z, "habit repeats identical z offset", 0.003);

    const free = { deviation: 0.03, most: 0.06 } as const;
    const pureChance = playWith("chance", { x: free, z: free });
    const c1 = pureChance.frame("arm", "tip", 0.8).position;
    const c2 = pureChance.frame("arm", "tip", 1.6).position;
    assert.ok(Math.hypot(c1.x - c2.x, c1.z - c2.z) > 0.001, "chance varies across occurrences");
  });

  test("offMoment plays its greatest miss, habit and chance through the public SDK", (): void => {
    const run = (by: "habit" | "chance", spread: AutoMovieMotionVariation.ISpread) => playActs({
      seconds: 2.5,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        after("plan1", STAGE_START, 0.8),
        after("plan2", STAGE_START, 1.6),
        ...AutoMovieMotionVariation.offMoment({ id: "m1", planned: at("plan1"), [by]: spread, key: "beat" }),
        ...AutoMovieMotionVariation.offMoment({ id: "m2", planned: at("plan2"), [by]: spread, key: "beat" }),
        AutoMovieMotionVariation.manner({ id: "m", body: "arm", during: during(STAGE_START, null), of: ["m1 by habit", "m1", "m2 by habit", "m2"], seed: 11 }),
      ],
    });
    const byHabit = run("habit", { deviation: 0.05, most: 0.075 });
    const d1 = byHabit.second("m1") - 0.8;
    const d2 = byHabit.second("m2") - 1.6;
    assert.ok(Math.abs(d1) <= 0.075 + 0.002, "moment offset within the greatest miss");
    assertNear(d1, d2, "habit yields identical timing offset across occurrences", 0.002);

    const byChance = run("chance", { deviation: 0.05, most: 0.1 });
    assert.ok(Math.abs((byChance.second("m1") - 0.8) - (byChance.second("m2") - 1.6)) > 0.001, "chance draws different offsets");
  });

  test("manner varies with seed, respects finite during and of scope, and reports unknown ids", (): void => {
    const base = { x: 0, y: 0.85, z: 0.65 };
    const runSeed = (seed: number) => playActs({
      seconds: 2.5,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        after("pIn", STAGE_START, 0.7),
        after("pOther", STAGE_START, 0.8),
        ...AutoMovieMotionVariation.offMoment({ id: "inScope", planned: at("pIn"), chance: { deviation: 0.05, most: 0.1 }, key: "k" }),
        ...AutoMovieMotionVariation.offMoment({ id: "unlisted", planned: at("pOther"), chance: { deviation: 0.05, most: 0.1 }, key: "k" }),
        after("windowEnd", at("inScope"), 0.3),
        AutoMovieMotionReach.bring({
          id: "afterDuring", from: { type: "instant", id: "windowEnd", offset: 0.1 },
          end: onPart("arm", "tip"),
          target: AutoMovieMotionVariation.offPlace({ target: worldAt(base), chance: { x: { deviation: 0.04, most: 0.08 }, z: { deviation: 0.04, most: 0.08 } }, key: "p" }),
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
