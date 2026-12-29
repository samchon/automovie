import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieFrameReference } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEG_EXERCISES } from "../../internal/exercise/LEG_EXERCISES";
import { exerciseBody } from "../../internal/exercise/exerciseBody";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { during } from "../../internal/statement/during";
import { located } from "../../internal/statement/located";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { sum } from "../../internal/statement/sum";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { compileActs } from "../../internal/test/staging/compileActs";
import { drawActs } from "../../internal/test/staging/drawActs";
import { findStatement } from "../../internal/test/staging/findStatement";
import { numberOf } from "../../internal/test/staging/numberOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { placeWalker } from "../../internal/test/staging/placeWalker";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { floorWays } from "../../internal/whole-body/floorWays";
import { AutoMovieMotionExpression } from "../../templates/expression/expressive/AutoMovieMotionExpression";
import { AutoMovieMotionReaction } from "../../templates/expression/reaction/AutoMovieMotionReaction";
import { AutoMovieMotionPassage } from "../passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../target/AutoMovieMotionReach";
import { AutoMovieMotionVariation } from "./AutoMovieMotionVariation";

useStageCompiler();

test.each([8, 16])("Hold draw identity and one sided motion results across reordered cut inputs (%i occurrences)", (count) => {
  const body = placeReacher({ id: "arm", length: 0.5, at: ORIGIN });
  const ids = Array.from({ length: count }, (_, i) => "beat" + i);
  const run = (reverse: boolean, nested: boolean, seed: number) => {
    const moments = ids.map((id, i) => {
      const draw = { type: "drawn", per: "occurrence", key: "beat", law: "normal", mean: 0.25, deviation: 0.02, most: 0.05 } as const;
      return after(id, at("start", i), nested ? sum(draw, 0) : draw);
    });
    const cut = at("start", count / 2);
    const manners = [during(STAGE_START, cut), during(cut, null)].map((span, i) =>
      AutoMovieMotionVariation.manner({ id: "mood" + i, body: "arm", during: span, of: ids.slice(i * count / 2, (i + 1) * count / 2), seed: seed + i }));
    const { played, errors, warnings } = drawActs({
      seconds: count, gravity: 0, bodies: [body],
      statements: reverse ? [...moments.reverse(), ...manners.reverse()] : [...moments, ...manners],
    });
    assert.deepEqual(errors, []);
    // A finite cut can require the resolved clock to disambiguate a scope.
    for (const { kind, path, value, reason } of warnings) {
      assert.equal(kind, "ambiguous");
      assert.match(reason, /resolved bounds confirm/);
      const scope = manners.findIndex(({ id }) => id === value);
      assert.ok(scope >= 0);
      assert.equal(path, `$.statements[${2 + count + scope}].during`);
      assert.ok(manners[scope]!.of?.some((id) => reason.endsWith(`"${id}".`)));
    }
    const seconds = ids.map((id) => played.second(id));
    for (const [i, second] of seconds.entries()) assertNear(second, i + 0.25, ids[i]!, 0.051);
    const samples = (["left", "right"] as const).map((side) =>
      played.reader.read({ second: count / 2, side, rates: true }));
    return { seconds, samples };
  };
  const original = run(false, false, 7);
  assert.deepEqual(run(true, false, 7), original);
  assert.deepEqual(run(true, true, 7), original);
  assert.notDeepEqual(run(false, false, 19).seconds, original.seconds);
  assert.deepEqual(run(false, false, 7), original);
});

describe("Deviations of a body and of an occasion", (): void => {
  const NARROW = { deviation: 0.01, most: 0.02 } as const;
  const WIDE = { deviation: 0.02, most: 0.06 } as const;

  test.each([8, 16])("Prove each motion feature with a matching omitted act and attributed failure, %i keys", (count) => {
    const built: string[] = [];
    const observed: number[] = [];
    const unlisted: number[] = [];
    let keys = 0;
    checkVaried({
      seconds: count + 1,
      body: (id) => placeReacher({ id, length: 0.4, at: checkVaried.placed(id, ORIGIN) }),
      numbers: { beat: checkVaried.span(0.5, "begin", "key0") },
      act: (who, { beat }) => {
        built.push(who);
        const key = (index: number): AutoMovieMotionPosture.IPlay.IKey => {
          ++keys;
          return { when: index === 0 ? beat : 0.5, values: [{ of: "turn", value: index % 2 === 0 ? 10 : -10 }] };
        };
        const turn = AutoMovieMotionPosture.play({
          id: checkVaried.actOf(who), from: STAGE_START, body: who, pace: { type: "keyed" },
          keys: [key(0), ...Array.from({ length: count - 1 }, (_, i) => key(i + 1))],
        });
        if (who === "beside") return [turn];
        // Reuse the same number on another joint of the named body outside the manner.
        return [turn, AutoMovieMotionPosture.play({
          id: "unlisted lift", from: STAGE_START, body: who, pace: { type: "keyed" },
          keys: [
            { when: beat, values: [{ of: "lift", value: 45 }] },
            { when: 0.5, values: [{ of: "lift", value: 40 }] },
          ],
        })];
      },
      holds: (played, who) => {
        for (let i = 0; i < count; ++i) {
          const atKey = checkVaried.secondOf(played, who, "key" + i);
          assertNear(played.value(who, "turn", atKey), i % 2 === 0 ? 10 : -10, who + " turn " + i, 0.5);
        }
        if (who === "named") {
          const lift = played.second("unlisted lift/key0");
          unlisted.push(lift);
          assertNear(played.value(who, "lift", lift), 45, "unlisted lift", 0.5);
          assertNear(played.value(who, "lift", played.second("unlisted lift/end")), 40, "unlisted return", 0.5);
        } else {
          observed.push(checkVaried.secondOf(played, who, "key0"));
          if (observed.length > 3)
            assertNear(played.second("beside cue"), observed.length === 4 ? (count + 1) / 2 : 0, "scoped cue", 0.001);
        }
      },
    });
    assert.equal(observed.length, 5);
    assert.equal(unlisted.length, 5);
    for (const beat of unlisted) assertNear(beat, 0.5, "unlisted beat of the named body", 0.001);
    for (const beat of observed) assertNear(beat, 0.5, "unlisted beat", 0.001);
    assert.deepEqual(built, ["named", "beside", "named", "beside"]);
    assert.equal(keys, 4 * count);
  });

  test.each([8, 16])("Avoid empty variation frames and repeated pose and location copies, %i calls", (count) => {
    const draft = after("when", STAGE_START, 0.25);
    const dirty = { ...draft, label: undefined };
    const target = worldAt(ORIGIN);
    let copies = 0, offsets = 0;
    for (let i = 0; i < count; ++i) {
      const source = { file: "sign.ts", line: i + 1, column: 1 };
      const [clean, stripped] = located(undefined, [draft, dirty]);
      if (clean !== draft) ++copies;
      assert.deepEqual(stripped, draft);
      const placed = located(source, [draft]);
      assert.deepEqual(placed, [{ ...draft, location: source }]);
      assert.deepEqual(located(undefined, placed), [draft]);
      const habit = i % 2 === 0, chance = i % 4 >= 2;
      let frame = AutoMovieMotionVariation.offPlace({
        target, key: "trail", habit: habit ? { x: NARROW } : {}, ...(chance ? { chance: { y: WIDE } } : {}),
      });
      const draws: string[] = [];
      while (frame.type === "offset" && frame !== target) {
        ++offsets;
        for (const [axis, draw] of Object.entries(frame.shift ?? {}))
          if (typeof draw === "object" && "per" in draw) draws.push(`${axis} ${draw.per}`);
        frame = frame.from;
      }
      assert.equal(frame, target);
      assert.deepEqual(draws, [...(chance ? ["y occurrence"] : []), ...(habit ? ["x body"] : [])]);
    }
    assert.deepEqual({ copies, offsets }, { copies: 0, offsets: count });
  });

  test.each([8, 16])("both expressions and reactions prepare only two distinct value lists for %i channels", (count) => {
    let reads = 0, names = 0;
    const shows = Object.fromEntries(Array.from({ length: count }, (_, i) => [i === 0 ? "leftEye" : `channel${i}`, i / count]));
    Object.defineProperty(shows, "leftEye", { enumerable: true, get() { ++reads; return 0.5; } });
    const body = { id: "performer", names: { get leftEye() { ++names; return "channel0"; } } };
    const start = { from: STAGE_START, id: "act", body };
    const times = [0.5, 0.25, 0.5] as const;
    const expression = AutoMovieMotionExpression.show({
      ...start, face: { intensity: 1, times, shows }, intensity: 0.5, rises: 0.5, holds: 0.25, falls: 0.5,
    });
    const reaction = AutoMovieMotionReaction.give({
      ...start, how: { lean: 2, goes: 0.01, face: shows, times }, way: { x: 0, z: 1 }, notices: 0.1, share: 0.5, chestAngle: 4, side: "left",
    });
    assert.equal(reads, 2);
    const rows = [findStatement(expression, "way/face/way/plays", "keys"), findStatement(reaction, "way/leans/way/plays", "keys")];
    for (const { keys } of rows) {
      assert.equal(keys.length, 4);
      for (const [i, { values }] of keys.entries()) {
        assert.equal(values.length, count);
        for (const [j, { of, value }] of values.entries()) {
          assert.equal(of, `channel${j}`);
          assert.equal(numberOf(value), i === 0 || i === 3 ? 0 : j === 0 ? 0.25 : j / (2 * count));
        }
      }
    }
    const lists = rows.map(({ keys }) => new Set(keys.map(({ values }) => values)).size);
    assert.deepEqual({ names, lists }, { names: 2, lists: [2, 2] });
  });

  test.each([8, 16])("only bodies that sit or lie back prepare the seat, %i performers", (count) => {
    let soles = 0, unused = 0, poses = 0;
    const ground = onPart("ground");
    for (let i = 0; i < count; ++i) {
      const name = i % 3 === 1 ? "shoe" : "pad";
      const body = { id: "a", names: { get leftSole() { ++soles; return name; } } };
      const before = soles;
      const floor = floorWays({ body, stood: STAGE_START, ground });
      assert.equal(floor.flat().leans, 90);
      unused += soles - before;
      const back = floor.lying();
      poses += new Set([back, floor.lying()]).size;
      assert.equal(back.leans, -90);
      assert.equal(back.hips, floor.sitting().hips);
      assert.deepEqual(back.hips, {
        y: null,
        z: { type: "length", from: onPart("a"), to: onPart("a", name), share: -0.54 },
      });
    }
    assert.deepEqual({ unused, soles, poses }, { unused: 0, soles: count, poses: count });
  });

  test.each([8, 16])("the bottom of each of %i split squats is held in place", (count) => {
    let shifts = 0;
    const ground = onPart("ground");
    for (let i = 0; i < count; ++i) {
      const p = exerciseBody({
        body: "a", stood: STAGE_START, ground, side: i % 2 === 0 ? "left" : "right", count: 2,
        alternates: false, expanded: false, order: undefined, on: { site: ground },
      });
      const { set } = LEG_EXERCISES.splitSquat(p);
      assert.ok(set);
      const [bottom, held] = set.turns[0]!.positions;
      assert.ok(bottom && held);
      assert.deepEqual([bottom.name, bottom.arrives, held.name, held.arrives], ["bottom", 1.5, "held", 0.2]);
      assert.deepEqual(bottom.hips, p.legs({ y: -0.43, z: 0.409 }));
      assert.deepEqual(bottom.chest, p.legs({ z: 0.43 }));
      assert.deepEqual(held.hips, bottom.hips);
      assert.deepEqual(held.chest, bottom.chest);
      shifts += new Set([bottom.hips, bottom.chest, held.hips, held.chest]).size;
    }
    assert.equal(shifts, 2 * count);
  });

  test.each([8, 16])("a repeated limb reads its %i shares once including both ends", (count) => {
    let reads = 0;
    const step = (i: number) => ({
      get share() { ++reads; return i / (count - 1); },
      values: [{ of: "elbow", value: i }] as const,
    });
    const group = AutoMovieMotionPassage.repeat({
      id: "swing", from: STAGE_START, period: { prefers: 1 }, count: 2,
      parts: [{ id: "arm", phase: 0, contacts: [], positions: [], joints: [{
        body: "performer", pace: { type: "keyed" },
        keys: [step(0), step(1), ...Array.from({ length: count - 2 }, (_, i) => step(i + 2))],
      }] }],
    });
    const [base] = findStatement(group, "way/pass", "cycle").members[0]!.statements;
    assert.ok(base?.type === "base");
    assert.deepEqual(base.keys.map(({ values }) => values[0]!.value), Array.from({ length: count }, (_, i) => i));
    assert.equal(reads, count);
    assert.equal(base.during.from, base.keys[0]!.at);
    assert.equal(base.during.to, base.keys.at(-1)!.at);
  });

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

  test.each(["habit", "chance"] as const)("offPlace keeps the same %s draws when an empty frame is absent", (per) => {
    const base = worldAt({ x: 0, y: 0.85, z: 0.65 });
    const target = AutoMovieMotionVariation.offPlace({ target: base, key: "mark", [per]: { x: NARROW } });
    const spread = { type: "drawn", law: "normal", mean: 0, ...NARROW, key: "mark x" } as const;
    const full = per === "habit"
      ? shifted(shifted(base, { x: { ...spread, per: "body" } }), {})
      : shifted(shifted(base, {}), { x: { ...spread, per: "occurrence" } });
    const play = (mark: IAutoMovieFrameReference) => playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        AutoMovieMotionReach.through({
          id: "touch", from: STAGE_START, targets: [
            { end: onPart("arm", "tip"), target: mark, arrives: 0.8, stance: UNSTATED },
            { end: onPart("arm", "tip"), target: mark, arrives: 0.8, stance: UNSTATED },
          ],
        }),
        AutoMovieMotionVariation.manner({ id: "m", body: "arm", during: during(STAGE_START, null), of: ["touch"], seed: 7 }),
      ],
    });
    const old = play(full), actual = play(target);
    for (const second of [0, 0.4, 0.8, 1.2, 1.6, 2]) for (const side of ["left", "right"] as const)
      assert.deepEqual(actual.frame("arm", "tip", second, side), old.frame("arm", "tip", second, side));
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

  test("manner varies with seed, respects finite during and of scope", (): void => {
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
  });

  test("manner reports the unknown statement in its scope", (): void => {
    const unknown = compileActs({
      seconds: 1,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionVariation.manner({ id: "bad", body: "arm", during: during(STAGE_START, null), of: ["doesNotExist"], seed: 3 })],
    });
    assert.ok(!unknown.success);
    assert.deepEqual(unknown.errors.map(({ kind, segments, value }) => [kind, segments, value]), [
      ["reference", ["statements", 2, "of", 0], "doesNotExist"],
    ]);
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
