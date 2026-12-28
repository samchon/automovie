import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { during } from "../../internal/statement/during";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { compileActs } from "../../internal/test/staging/compileActs";
import { drawActs } from "../../internal/test/staging/drawActs";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { placeWalker } from "../../internal/test/staging/placeWalker";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionPassage } from "../passage/AutoMovieMotionPassage";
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
    assert.ok(AutoMovieGeometryMath.hypot(c1.x - c2.x, c1.z - c2.z) > 0.001, "chance varies across occurrences");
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

  test("manner passes values to tables, shifts place and time, and covers all statements of the body when of is omitted", (): void => {
    const base = { x: 0, y: 0.85, z: 0.65 };
    const playSkill = (skill: number) => playActs({
      seconds: 2,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        AutoMovieMotionReach.bring({
          id: "reaches", from: STAGE_START, end: onPart("arm", "tip"),
          target: shifted(worldAt(base), { x: { type: "table", by: "skill", rows: [{ at: 0, value: -0.05 }, { at: 1, value: 0.05 }] } }),
          arrives: { type: "table", by: "skill", rows: [{ at: 0, value: 1.2 }, { at: 1, value: 0.5 }] },
          stance: UNSTATED,
        }),
        AutoMovieMotionVariation.manner({
          id: "level", body: "arm", during: during(STAGE_START, null),
          of: ["reaches"],
          values: [{ name: "skill", value: skill }],
        }),
      ],
    });
    const novice = playSkill(0);
    const practised = playSkill(1);
    assertNear(novice.second("reaches/arrival"), 1.2, "table reads skill 0 for arrival");
    assertNear(practised.second("reaches/arrival"), 0.5, "table reads skill 1 for arrival");
    assertNear(novice.frame("arm", "tip", 1.2).position.x, -0.05, "table reads skill 0 for target x");
    assertNear(practised.frame("arm", "tip", 0.5).position.x, 0.05, "table reads skill 1 for target x");

    // Omitting `of` covers every statement that names the body (goal table and place shift alike).
    const bodyWide = playActs({
      seconds: 1.2,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        AutoMovieMotionReach.bring({
          id: "reaches", from: STAGE_START, end: onPart("arm", "tip"),
          target: shifted(worldAt(base), { x: { type: "table", by: "skill", rows: [{ at: 0, value: -0.04 }, { at: 1, value: 0.04 }] } }),
          arrives: 0.6,
          stance: UNSTATED,
        }),
        AutoMovieMotionVariation.manner({
          id: "allBody", body: "arm", during: during(STAGE_START, null),
          values: [{ name: "skill", value: 1 }],
        }),
      ],
    });
    assertNear(bodyWide.frame("arm", "tip", 0.6).position.x, 0.04, "omitted of reaches body goal table");

    const baseline = playActs({
      seconds: 2,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        AutoMovieMotionReach.bring({
          id: "reaches", from: STAGE_START, end: onPart("arm", "tip"),
          target: worldAt(base), arrives: 0.7, stance: UNSTATED,
        }),
      ],
    });
    assertNear(baseline.second("reaches/arrival"), 0.7, "unshifted arrival is 0.7 s");
    assertNear(baseline.frame("arm", "tip", 0.7).position.x, base.x, "unshifted target x is 0");

    const offsetRun = playActs({
      seconds: 2,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        AutoMovieMotionReach.bring({
          id: "reaches", from: STAGE_START, end: onPart("arm", "tip"),
          target: worldAt(base), arrives: 0.7, stance: UNSTATED,
        }),
        AutoMovieMotionVariation.manner({
          id: "offset", body: "arm", during: during(STAGE_START, null),
          of: ["reaches"],
          shift: { place: { x: 0.04 }, time: 0.2 },
        }),
      ],
    });
    const arrivedAt = offsetRun.second("reaches/arrival");
    assertNear(arrivedAt, 0.9, "shift.time moves arrival from 0.7 s to 0.9 s");
    const tip = offsetRun.frame("arm", "tip", arrivedAt).position;
    assertNear(tip.x, base.x + 0.04, "shift.place moves reached target along x");
    assertNear(tip.y, base.y, "unshifted y stays at target");
    assertNear(tip.z, base.z, "unshifted z stays at target");
  });

  test("manner shift.place reaches course and cycle footfall contacts", (): void => {
    const ground = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const walker = placeWalker({ id: "walker", legs: 2, height: 0.52, speed: 0 });
    const rest = playActs({ seconds: 0.1, gravity: 0, bodies: [walker], statements: [] });
    const f0 = rest.frame("walker", "foot0", 0).position;
    const f1 = rest.frame("walker", "foot1", 0).position;
    const shiftZ = 0.03;
    const course = drawActs({
      seconds: 1,
      gravity: 0,
      bodies: [ground, walker],
      statements: [
        AutoMovieMotionPassage.course({
          id: "stands", from: STAGE_START,
          beats: [{ name: "hold", arrives: 0.5, sets: "begin", turns: null, root: null, named: [], joints: [], free: [] }],
          contacts: [
            { a: worldAt({ x: f0.x, y: 0, z: f0.z }), b: onPart("walker", "foot0"), from: "hold", to: null, sets: "begin" },
            { a: worldAt({ x: f1.x, y: 0, z: f1.z }), b: onPart("walker", "foot1"), from: "hold", to: null, sets: "begin" },
          ],
          balanced: [],
        }),
        AutoMovieMotionVariation.manner({
          id: "drift", body: "walker", during: during(STAGE_START, null),
          shift: { place: { z: shiftZ } },
        }),
      ],
    });
    assertNear(course.played.frame("walker", "foot0", 0.7).position.z, f0.z + shiftZ, "course foot0 contact shifted along z", 0.002);
    assertNear(course.played.frame("walker", "foot1", 0.7).position.z, f1.z + shiftZ, "course foot1 contact shifted along z", 0.002);

    const cycle = drawActs({
      seconds: 1.2,
      gravity: 0,
      bodies: [ground, walker],
      statements: [
        AutoMovieMotionPassage.repeat({
          id: "taps", from: STAGE_START, period: { least: 0.5, most: 0.5 }, count: 2,
          parts: [{
            id: "both", phase: 0,
            positions: [{ name: "still", share: 0.5, root: null, named: [], bends: [] }],
            contacts: [
              { a: worldAt({ x: f0.x, y: 0, z: f0.z }), b: onPart("walker", "foot0"), from: 0.2, to: 0.8, sets: null },
              { a: worldAt({ x: f1.x, y: 0, z: f1.z }), b: onPart("walker", "foot1"), from: 0.2, to: 0.8, sets: null },
            ],
            joints: [],
          }],
        }),
        AutoMovieMotionVariation.manner({
          id: "driftCycle", body: "walker", during: during(STAGE_START, null),
          shift: { place: { z: shiftZ } },
        }),
      ],
    });
    assertNear(cycle.played.frame("walker", "foot0", 0.75).position.z, f0.z + shiftZ, "cycle foot0 contact shifted along z", 0.002);
    assertNear(cycle.played.frame("walker", "foot1", 0.75).position.z, f1.z + shiftZ, "cycle foot1 contact shifted along z", 0.002);
  });
});
