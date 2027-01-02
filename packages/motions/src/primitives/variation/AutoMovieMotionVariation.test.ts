import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieFrameReference } from "@automovie/interface";
import { AutoMovieKinematicsStagingReading } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEG_EXERCISES } from "../../internal/exercise/LEG_EXERCISES";
import { exerciseBody } from "../../internal/exercise/exerciseBody";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { comes } from "../../internal/statement/comes";
import { during } from "../../internal/statement/during";
import { located } from "../../internal/statement/located";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { sum } from "../../internal/statement/sum";
import { wished } from "../../internal/statement/wished";
import { readStillRigs } from "../../internal/test/matrix/readStillRigs";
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
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { withStageCompiler } from "../../internal/test/staging/withStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { floorWays } from "../../internal/whole-body/floorWays";
import { AutoMovieMotionExpression } from "../../templates/expression/expressive/AutoMovieMotionExpression";
import { AutoMovieMotionReaction } from "../../templates/expression/reaction/AutoMovieMotionReaction";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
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
  const NARROW = { law: "normal", deviation: 0.01, most: 0.02 } as const;
  const WIDE = { law: "even", deviation: 0.02, most: 0.06 } as const;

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
          // Both seeds play twice before the two table rows introduce the cue.
          if (observed.length > 4)
            assertNear(played.second("beside cue"), observed.length === 5 ? (count + 1) / 2 : 0, "scoped cue", 0.001);
        }
      },
    });
    assert.equal(observed.length, 6);
    assert.equal(unlisted.length, 6);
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
      ...start, face: { shows }, intensity: 0.5, rises: 0.5, holds: 0.25, falls: 0.5,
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
      const floor = floorWays({ body, stood: STAGE_START, ground, first: "right", form: floorWays.FORM });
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
      parts: [{ id: "arm", phase: 0, overlap: 0, contacts: [], positions: [], joints: [{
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
    const drawn = { type: "drawn", mean: 0 } as const;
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
    const spread = { type: "drawn", mean: 0, ...NARROW, key: "mark x" } as const;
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
    const playWith = (by: "habit" | "chance", miss: AutoMovieMotionVariation.ISpreadPlace, seed: number) => playActs({
      seconds: 2.2,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        AutoMovieMotionReach.through({
          id: "shows", from: STAGE_START, targets: [
            { end: onPart("arm", "tip"), target: AutoMovieMotionVariation.offPlace({ target: worldAt(base), [by]: miss, key: "mark" }), arrives: 0.8, stance: UNSTATED },
            { end: onPart("arm", "tip"), target: AutoMovieMotionVariation.offPlace({ target: worldAt(base), [by]: miss, key: "mark" }), arrives: 0.8, stance: UNSTATED },
          ],
        }),
        AutoMovieMotionVariation.manner({ id: "m", body: "arm", during: during(STAGE_START, null), of: ["shows"], seed }),
      ],
    });
    const spread = { law: "normal", deviation: 0.03, most: 0.045 } as const;
    const free = { law: "normal", deviation: 0.03, most: 0.06 } as const;
    for (const [by, width] of [["habit", spread], ["chance", free]] as const) {
      const measure = (seed: number) => {
        const play = playWith(by, { x: width, z: width }, seed);
        const first = play.frame("arm", "tip", 0.8).position;
        const next = play.frame("arm", "tip", 1.6).position;
        for (const point of [first, next]) {
          assertNear(point.y, base.y, "absent y axis");
          assert.ok(Math.abs(point.x - base.x) <= width.most + 0.002, "x within the greatest miss");
          assert.ok(Math.abs(point.z - base.z) <= width.most + 0.002, "z within the greatest miss");
        }
        if (by === "habit") {
          assertNear(first.x, next.x, "habit repeats identical x offset", 0.003);
          assertNear(first.z, next.z, "habit repeats identical z offset", 0.003);
        } else assert.ok(AutoMovieGeometryMath.hypot(first.x - next.x, first.z - next.z) > 0.001, "chance varies across occurrences");
        return [first, next];
      };
      assert.notDeepEqual(withStageCompiler.replay(7, measure), withStageCompiler.replay(19, measure));
    }
  });

  test("offMoment plays its greatest miss, habit and chance through the public SDK", (): void => {
    const run = (by: "habit" | "chance", spread: AutoMovieMotionVariation.ISpread, seed: number) => playActs({
      seconds: 2.5,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        after("plan1", STAGE_START, 0.8),
        after("plan2", STAGE_START, 1.6),
        ...AutoMovieMotionVariation.offMoment({ id: "m1", planned: at("plan1"), [by]: spread, key: "beat" }),
        ...AutoMovieMotionVariation.offMoment({ id: "m2", planned: at("plan2"), [by]: spread, key: "beat" }),
        AutoMovieMotionVariation.manner({ id: "m", body: "arm", during: during(STAGE_START, null), of: ["m1 by habit", "m1", "m2 by habit", "m2"], seed }),
      ],
    });
    // An even law reaches only as far as its deviation, whatever the greatest miss allows.
    for (const [by, law, most, farthest] of [["habit", "normal", 0.075, 0.075], ["chance", "even", 0.1, 0.05]] as const) {
      const measure = (seed: number) => {
        const played = run(by, { law, deviation: 0.05, most }, seed);
        const d1 = played.second("m1") - 0.8;
        const d2 = played.second("m2") - 1.6;
        assert.ok(Math.max(Math.abs(d1), Math.abs(d2)) <= farthest + 0.002, "moment offset within the greatest miss");
        if (by === "habit") assertNear(d1, d2, "habit yields identical timing offset across occurrences", 0.002);
        else assert.ok(Math.abs(d1 - d2) > 0.001, "chance draws different offsets");
        return [d1, d2];
      };
      assert.notDeepEqual(withStageCompiler.replay(11, measure), withStageCompiler.replay(19, measure));
    }
  });

  test("a habit is one draw for each key of each body, and a seed of its own needs no manner", () => {
    const bodies = ["one", "two"] as const;
    const habit = { law: "even", deviation: 0.1, most: 0.1 } as const;
    const measure = (seed: number) => {
      const played = playActs({
        seconds: 2, gravity: 0,
        bodies: bodies.map((id, i) => placeReacher({ id, length: 0.5, at: { ...ORIGIN, x: 2 * i } })),
        statements: [
          after("plan", STAGE_START, 1),
          ...bodies.flatMap((who) => {
            // The first two share a key, and the third has one of its own.
            const moments = ["a", "a", "b"].flatMap((key, i) =>
              AutoMovieMotionVariation.offMoment({ id: `${who}${i}`, planned: at("plan"), key, habit }));
            return [...moments, AutoMovieMotionVariation.manner({
              id: `${who} mood`, body: who, during: during(STAGE_START, null), of: moments.map(({ id }) => id), seed,
            })];
          }),
          after("own", STAGE_START, { type: "drawn", law: "even", mean: 1, deviation: 0.1, per: "occurrence", key: "a", seed: 5 }),
        ],
      });
      return { own: played.second("own"), late: bodies.map((who) => [0, 1, 2].map((i) => played.second(`${who}${i}`) - 1)) };
    };
    const [first, other] = [7, 19].map((seed) => withStageCompiler.replay(seed, measure)) as [ReturnType<typeof measure>, ReturnType<typeof measure>];
    for (const { late } of [first, other]) {
      for (const [same, again, next] of late as [number, number, number][]) {
        assertNear(again, same, "one habit", 1e-9);
        assert.ok(Math.abs(next - same) > 0.001, "another key is another habit");
        for (const miss of [same, next]) assert.ok(Math.abs(miss) <= 0.1 + 1e-9, "within the greatest miss");
      }
      assert.ok(Math.abs(late[0]![0]! - late[1]![0]!) > 0.001, "another body has another habit");
    }
    assert.ok(Math.abs(first.late[0]![0]! - other.late[0]![0]!) > 0.001, "another seed is another body");
    assert.equal(first.own, other.own, "no manner changes a draw with its own seed");
    assert.ok(Math.abs(first.own - 1) > 0.001 && Math.abs(first.own - 1) <= 0.1, "it is drawn all the same");
  });

  test("a manner counts for what begins at its begin and not for what begins at its end", () => {
    const reads = (within: number, otherwise: number) => ({ type: "table" as const, by: "skill", rows: [{ at: 1, value: within }], otherwise });
    const show = (id: string, of: string, arrives: AutoMovieMotionWhen, value: ReturnType<typeof reads>) => AutoMovieMotionPosture.show({
      id, from: STAGE_START, arrives, lasts: 0, bends: [{ coordinate: { body: "arm", of }, value }],
    });
    const play = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        after("from", STAGE_START, 0.5), after("half", at("from"), 0.5), after("to", at("half"), 0.5),
        show("first", "turn", at("from"), reads(30, 10)), show("middle", "bend", at("half"), reads(-100, -60)), show("last", "lift", at("to"), reads(80, 60)),
        AutoMovieMotionVariation.manner({
          id: "window", body: "arm", during: during(at("from"), at("to")), of: ["first", "middle", "last"], values: [{ name: "skill", value: 1 }],
        }),
      ],
    });
    assertNear(play.value("arm", "turn", 0.5), 30, "at the begin", 0.501);
    assertNear(play.value("arm", "bend", 1), -100, "within", 0.501);
    assertNear(play.value("arm", "lift", 1.5), 60, "at the end", 0.501);
  });

  test("a free shift varies the pose without a selected wish and returns it at both boundaries", () => {
    const measure = (seed: number, free = 2) => {
      const play = playActs({
        seconds: 3,
        bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
        statements: [
          after("begins", STAGE_START, 0.5), after("ends", STAGE_START, 2.5),
          AutoMovieMotionVariation.manner({
            id: "loose", body: "arm", during: during(at("begins"), at("ends")), shift: { free }, seed,
          }),
        ],
      });
      return [0, 0.5, 1, 1.5, 2, 2.5, 3].map((second) =>
        ["turn", "lift", "bend"].map((joint) => play.value("arm", joint, second)));
    };
    const rest = measure(7, 0);
    const first = withStageCompiler.replay(7, measure);
    const other = withStageCompiler.replay(19, measure);
    assert.notDeepEqual(first[3], other[3]);
    for (const result of [first, other]) {
      for (const index of [0, 1, 5, 6]) assert.deepEqual(result[index], rest[index]);
      for (const index of [2, 3, 4]) assert.notDeepEqual(result[index], rest[index]);
    }
  });

  test("a place shift follows the selected target's rotated axes and leaves the next reach unchanged", () => {
    const base = { x: 0, y: 0.85, z: 0.65 };
    const target = shifted(worldAt(base), undefined, rotatedBy("z", 90));
    const play = playActs({
      seconds: 2,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        after("again", STAGE_START, 1),
        AutoMovieMotionReach.bring({ id: "first", from: STAGE_START, end: onPart("arm", "tip"), target, arrives: 0.8, stance: UNSTATED }),
        AutoMovieMotionReach.bring({ id: "next", from: at("again"), end: onPart("arm", "tip"), target, arrives: 0.8, stance: UNSTATED }),
        AutoMovieMotionVariation.manner({
          id: "higher", body: "arm", during: during(STAGE_START, null), of: ["first"], shift: { place: { x: 0.04 } },
        }),
      ],
    });
    for (const [id, y] of [["first", 0.89], ["next", 0.85]] as const) {
      const point = play.frame("arm", "tip", play.second(`${id}/arrival`)).position;
      assertNear(point.x, base.x, id + " world x");
      assertNear(point.y, y, id + " local x");
      assertNear(point.z, base.z, id + " world z");
    }
  });

  test("a displaced goal names both opposing manners in declaration order", () => {
    const bodies = ["a", "b"].map((id, i) => placeReacher({ id, length: 0.5, at: { ...ORIGIN, x: 2 * i } }));
    const goals = located(undefined, bodies.map(({ id }, i) => wished(`goal${i}`, at("beat"), {
      // With turn excluded the tip is confined to the YZ plane, regardless of lift and bend.
      by: [{ body: id, of: "lift" }, { body: id, of: "bend" }],
      end: onPart(id, "tip"), target: worldAt({ x: 2 * i, y: 0.85, z: 0.65 }),
    })));
    const beat = comes("beat", STAGE_START, 0.8);
    for (const reverse of [false, true]) {
      const places = [0.02, 0.03].map((x, i) => AutoMovieMotionVariation.manner({
        id: `place${i}`, body: "a", during: during(STAGE_START, null), of: ["goal0"], shift: { place: { x } },
      }));
      const moved = drawActs({
        seconds: 2, bodies, statements: [beat, ...goals, ...(reverse ? places.reverse() : places)],
      });
      assert.deepEqual(moved.errors.map(({ kind, path }) => [kind, path]), [["ambiguous", "$.statements[3]"]]);
      assert.deepEqual(moved.warnings.map(({ kind, path }) => [kind, path]), [["missed", "$.statements[3]"]]);
      assertNear(moved.played.frame("a", "tip", 0.8).position.x, 0, "turn excluded", 1e-6);
      const shiftedGoal = moved.played.report.statements.find(({ statement }) => statement.path.join("/") === "goal0");
      assert.ok(shiftedGoal);
      const displaced = shiftedGoal.answers.find(({ part, outcome }) => part === "x" && outcome.type === "nearest" && outcome.remains.unit === "m");
      assert.ok(displaced?.outcome.type === "nearest", JSON.stringify(shiftedGoal));
      assertNear(displaced.outcome.remains.value, reverse ? 0.03 : 0.02, "unreachable sideways displacement", 1e-6);
      assert.deepEqual(displaced.outcome.against.flatMap((one) =>
        one.type === "statement" ? [one.statement.path.join("/")] : []),
      reverse ? ["place1", "place0"] : ["place0", "place1"]);
    }
  });

  test("the first manner displaces a shared goal, but the first goal moves a shared instant", () => {
    const bodies = ["a", "b"].map((id, i) => placeReacher({ id, length: 0.5, at: { ...ORIGIN, x: 2 * i } }));
    const goals = located(undefined, bodies.map(({ id }, i) => wished(`goal${i}`, at("beat"), {
      end: onPart(id, "tip"), target: worldAt({ x: 2 * i, y: 0.85, z: 0.65 }),
    })));
    const beat = comes("beat", STAGE_START, 0.8);
    for (const reverse of [false, true]) {
      const places = [0.02, 0.03].map((x, i) => AutoMovieMotionVariation.manner({
        id: `place${i}`, body: "a", during: during(STAGE_START, null), of: ["goal0"], shift: { place: { x } },
      }));
      const moved = drawActs({
        seconds: 2, bodies, statements: [beat, ...goals, ...(reverse ? places.reverse() : places)],
      });
      assert.deepEqual(moved.warnings, []);
      assert.deepEqual(moved.errors.map(({ kind, path }) => [kind, path]), [["ambiguous", "$.statements[3]"]]);
      const reachable = moved.played.report.statements.find(({ statement }) => statement.path.join("/") === "goal0");
      assert.ok(reachable?.answers.some(({ part, outcome }) => part === "x" && outcome.type === "met"));
      assertNear(moved.played.frame("a", "tip", 0.8).position.x, reverse ? 0.03 : 0.02, "first manner");
      assertNear(moved.played.frame("b", "tip", 0.8).position.x, 2, "other goal");
      for (const equal of [false, true]) for (const swap of [false, true]) {
        const times = [0.02, equal ? 0.02 : 0.03].map((time, i) => AutoMovieMotionVariation.manner({
          id: `time${i}`, body: bodies[i]!.id, during: during(STAGE_START, null), of: [`goal${i}`], shift: { time },
        }));
        const changed = drawActs({
          seconds: 2, bodies,
          statements: [beat, ...(swap ? [...goals].reverse() : goals), ...(reverse ? times.reverse() : times)],
        });
        const shift = swap && !equal ? 0.03 : 0.02;
        assert.deepEqual(changed.warnings.map(({ kind, path }) => [kind, path]), [["missed", "$.statements[2]"]]);
        assertNear(Number(changed.warnings[0]!.value), shift, "gap from the preferred time");
        assert.deepEqual(changed.errors.map(({ kind, value }) => [kind, value]), equal ? [] : [["conflict", "beat"]]);
        assertNear(changed.played.second("beat"), 0.8 + shift, "first statement");
        if (equal && !swap) {
          const fixed = playActs({
            seconds: 2, bodies, statements: [after("beat", STAGE_START, 0.8), ...goals, ...times],
          });
          assertNear(fixed.second("beat"), 0.8, "equal hard bounds leave no room to shift");
        }
      }
    }
  });

  test("manner varies with seed, respects finite during and of scope", (): void => {
    const base = { x: 0, y: 0.85, z: 0.65 };
    const runSeed = (seed: number) => playActs({
      seconds: 2.5,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        after("pIn", STAGE_START, 0.7),
        after("pOther", STAGE_START, 0.8),
        ...AutoMovieMotionVariation.offMoment({ id: "inScope", planned: at("pIn"), chance: { law: "normal", deviation: 0.05, most: 0.1 }, key: "k" }),
        ...AutoMovieMotionVariation.offMoment({ id: "unlisted", planned: at("pOther"), chance: { law: "normal", deviation: 0.05, most: 0.1 }, key: "k" }),
        after("windowEnd", at("inScope"), 0.3),
        AutoMovieMotionReach.bring({
          id: "afterDuring", from: { type: "instant", id: "windowEnd", offset: 0.1 },
          end: onPart("arm", "tip"),
          target: AutoMovieMotionVariation.offPlace({ target: worldAt(base), chance: { x: { law: "normal", deviation: 0.04, most: 0.08 }, z: { law: "normal", deviation: 0.04, most: 0.08 } }, key: "p" }),
          arrives: 0.6, stance: UNSTATED,
        }),
        AutoMovieMotionVariation.manner({ id: "m", body: "arm", during: during(STAGE_START, at("windowEnd")), of: ["inScope by habit", "inScope", "afterDuring"], seed }),
      ],
    });
    const measure = (seed: number) => {
      const played = runSeed(seed);
      const afterPos = played.frame("arm", "tip", played.second("afterDuring/arrival")).position;
      return { afterPos, unlisted: played.second("unlisted"), inScope: played.second("inScope") };
    };
    const s7 = withStageCompiler.replay(7, measure);
    const s19 = withStageCompiler.replay(19, measure);
    assert.ok(Math.abs(s7.inScope - s19.inScope) > 0.001, "different seeds draw differently");
    for (const { afterPos, unlisted, inScope } of [s7, s19]) {
      assert.ok(Math.abs(inScope - 0.7) <= 0.1 + 0.001);
      assertNear(afterPos.x, base.x, "act outside finite during is not drawn along x");
      assertNear(afterPos.z, base.z, "act outside finite during is not drawn along z");
      assertNear(unlisted, 0.8, "id absent from of is not drawn");
    }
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
            id: "both", phase: 0, overlap: 0,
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

test.each(["habit", "chance"] as const)("a change of place key affects only the selected %s draw", (kind) => {
  const spread = { x: { law: "even", deviation: 0.05, most: 0.05 } } as const;
  const measure = (seed: number) => {
    const bodies = ["one", "two"].map((id, i) => placeReacher({ id, length: 0.5, at: { ...ORIGIN, x: 2 * i } }));
    const reach = (key: string) => {
      const played = playActs({
        seconds: 1, gravity: 0, bodies,
        statements: bodies.flatMap(({ id }, i) => {
          const target = worldAt({ x: 2 * i, y: 0.85, z: 0.65 });
          const act = AutoMovieMotionReach.through({
            id: id + " reaches", from: STAGE_START,
            targets: [{
              end: onPart(id, "tip"), arrives: 0.8, stance: UNSTATED,
              target: AutoMovieMotionVariation.offPlace({ target, key: i === 0 ? key : "mark", [kind]: spread }),
            }],
          });
          return [act, AutoMovieMotionVariation.manner({ id: id + " manner", body: id, seed, of: [act.id], during: during(STAGE_START, null) })];
        }),
      });
      return bodies.map(({ id }, i) => {
        const point = played.frame(id, "tip", 0.8).position;
        assertNear(point.y, 0.85, id);
        assertNear(point.z, 0.65, id);
        assert.ok(Math.abs(point.x - 2 * i) <= spread.x.most + 0.001);
        return point.x - 2 * i;
      });
    };
    const both = reach("mark");
    const changed = reach("other");
    if (kind === "habit") assert.ok(Math.abs(both[0]! - both[1]!) > 0.002, "one key on different bodies");
    assert.equal(changed[1], both[1], "unchanged body");
    // Two independent draws can be closer than the combined 2 mm targeting tolerance.
    const third = reach("third");
    assert.equal(third[1], both[1], "unchanged body");
    const gaps = [changed, third].map((point) => Math.abs(both[0]! - point[0]!));
    assert.ok(gaps.every((gap) => gap > 0) && Math.max(...gaps) > 0.002, JSON.stringify({ seed, kind, gaps }));
    return { both, changed, third };
  };
  assert.notDeepEqual(withStageCompiler.replay(7, measure), withStageCompiler.replay(19, measure));
});

test("a chance key changes one moment and a selected draw keeps its own seed", () => {
  const chance = { law: "even", deviation: 0.1, most: 0.1 } as const;
  const measure = (seed: number) => {
    const run = (key: string, selectBoth = true) => {
      const moments = ["first", "second"].flatMap((id, i) => AutoMovieMotionVariation.offMoment({
        id, planned: at("start", 1), chance, key: i === 0 ? key : "beat",
      }));
      const { played, errors, warnings } = drawActs({
        seconds: 2, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
        statements: [
          ...moments,
          after("own", STAGE_START, { type: "drawn", mean: 1, ...chance, per: "occurrence", key: "beat", seed: 5 }),
          AutoMovieMotionVariation.manner({
            id: "m", body: "arm", seed, during: during(STAGE_START, null),
            of: [...(selectBoth ? moments : moments.slice(0, 2)).map(({ id }) => id), "own"],
          }),
        ],
      });
      assert.deepEqual(errors, []);
      assert.deepEqual(warnings, []);
      for (const id of ["first", "second"]) assert.equal(played.second(id + " by habit"), 1);
      const result = { first: played.second("first"), second: played.second("second"), own: played.second("own") };
      for (const value of Object.values(result)) assert.ok(value >= 0.9 && value <= 1.1);
      return result;
    };
    const before = run("beat");
    const afterKey = run("other");
    assert.notEqual(afterKey.first, before.first);
    assert.equal(afterKey.second, before.second);
    assert.equal(afterKey.own, before.own);
    assert.notEqual(before.second, 1);
    const single = run("beat", false);
    assert.deepEqual(single, { ...before, second: 1 });
    return { before, afterKey, single };
  };
  const first = withStageCompiler.replay(7, measure);
  const next = withStageCompiler.replay(19, measure);
  assert.notEqual(first.before.first, next.before.first);
  assert.notEqual(first.before.own, 1);
  assert.equal(first.before.own, next.before.own);
});

test("a bodyless instant cannot supply the body of an independently seeded draw", () => {
  const cases = [
    { deviation: 0.1, most: 0.1 }, { deviation: 0, most: 0.1 }, { deviation: 0.1, most: 0 },
  ];
  const result = compileActs({
    seconds: 2, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
    statements: cases.map((spread, i) => after("beat" + i, STAGE_START, {
      type: "drawn", per: "body", key: "beat", seed: 5, law: "even", mean: 1, ...spread,
    })),
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind, segments, value }) => [kind, segments, value]),
    cases.flatMap((_, i) => ["least", "most"].map((bound) =>
      ["ambiguous", ["statements", 2 + i, "bounds", 0, bound, "per"], "body"])));
});

test("a cancelled manner stops selecting the later pose even if its own interval is open", () => {
  const input = (cut: number, arrives: AutoMovieMotionWhen): Parameters<typeof drawActs>[0] => ({
    seconds: 1, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
    statements: [
      AutoMovieMotionPosture.show({
        id: "pose", from: STAGE_START, arrives, lasts: 0,
        bends: [{ coordinate: { body: "arm", of: "lift" },
          value: { type: "table", by: "skill", rows: [{ at: 1, value: 70 }], otherwise: 55 } }],
      }),
      { type: "group", id: "window", until: { ...STAGE_START, offset: cut }, statements: [
        AutoMovieMotionVariation.manner({
          id: "skill", body: "arm", of: ["pose"], during: during(STAGE_START, null),
          values: [{ name: "skill", value: 1 }],
        }),
      ] },
    ],
  });
  // A cancelled window leaves the table on its fallback and its sole value unread.
  const unused = [{
    domain: "compiler", producer: "AutoMovieKinematicsStagingReading.read",
    kind: "unsupported", severity: "warning", value: "skill",
    segments: ["statements", 3, "statements", 0, "values", 0],
    path: "$.statements[3].statements[0].values[0]", sources: [], iterations: [],
    expected: "A value that a table reads", reason: 'No number of a statement reads "skill".',
    fix: "Read it in a table, or remove it.",
  }];
  for (const [cut, lift] of [[0, 55], [0.4, 55], [0.8, 55], [0.9, 70], [0.4, 55]] as const) {
    const { played, errors, warnings } = drawActs(input(cut, at("start", 0.8)));
    assert.deepEqual(errors, []);
    assert.deepEqual(warnings, cut <= 0.8 ? unused : [], `fixed arrival at cut ${cut}: ${JSON.stringify(warnings)}`);
    assertNear(played.value("arm", "lift", 0.8), lift, "skill at cancellation " + cut, 0.5);
  }
  const stopped = drawActs(input(0, 0.8));
  assert.deepEqual(stopped.errors, []);
  assert.deepEqual(stopped.warnings, unused);
  assertNear(stopped.played.value("arm", "lift", 0.8), 55, "cancelled at start", 0.5);
  // A numeric arrival is only preferred. Its bounds do not decide whether the window still applies.
  for (const cut of [0.4, 0.9, 0.4]) {
    const soft = drawActs(input(cut, 0.8));
    assert.deepEqual(soft.errors.map(({ kind, path, value }) => [kind, path, value]),
      [["ambiguous", "$.statements[3].statements[0].during", "skill"]]);
    assert.deepEqual(soft.warnings, []);
    assertNear(soft.played.value("arm", "lift", 0.8), 70, "ambiguous skill counts", 0.5);
  }
});

test("only an open manner includes the final instant of staging", () => {
  const finalLift = (closed: boolean) => {
    const played = playActs({
      seconds: 1, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        AutoMovieMotionPosture.show({
          id: "last", from: STAGE_START, arrives: at("close"), lasts: 0,
          bends: [{ coordinate: { body: "arm", of: "lift" },
            value: { type: "table", by: "skill", rows: [{ at: 1, value: 70 }], otherwise: 55 } }],
        }),
        AutoMovieMotionVariation.manner({
          id: "window", body: "arm", during: during(STAGE_START, closed ? at("close") : null),
          of: ["last"], values: [{ name: "skill", value: 1 }],
        }),
      ],
    });
    return played.value("arm", "lift", 1);
  };
  assertNear(finalLift(true), 55, "excluded at the stated end", 0.5);
  assertNear(finalLift(false), 70, "included through staging", 0.5);
});

test("a place shift moves selected points but leaves a selected surface course on its patch", () => {
  const frame = onPart("slider", "bottom");
  const top = onPart("table", "top");
  const attitude = { type: "free" } as const;
  for (const type of ["surface", "points"] as const) for (const x of [0, 0.04]) {
    const shift = type === "surface" ? 0 : x;
    const played = playActs({
      seconds: 1, gravity: 0,
      bodies: [
        placeBox({ id: "slider", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { x: -0.1 + shift, y: 0.1, z: 0 } }),
        placeBox({ id: "table", half: { x: 0.5, y: 0.1, z: 0.2 }, mass: null, at: { x: 0, y: -0.1, z: 0 } }),
      ],
      statements: [
        {
          type: "path", id: "way", during: during(STAGE_START, at("close")), pace: { type: "eased" },
          course: type === "surface"
            ? { type, frame, on: top, attitude, places: [{ place: { along: -0.1 } }, { place: { along: 0.1 } }] }
            : { type, frame, in: top, attitude, points: [{ place: { ...ORIGIN, x: -0.1 } }, { place: { ...ORIGIN, x: 0.1 } }] },
        },
        AutoMovieMotionVariation.manner({
          id: "move", body: "slider", during: during(STAGE_START, null), of: ["way"], shift: { place: { x } },
        }),
      ],
    });
    for (const [second, along] of [[0, -0.1], [0.5, 0], [1, 0.1]] as const) {
      const position = played.frame("slider", "bottom", second).position;
      assertNear(AutoMovieGeometryMath.hypot(position.x - along - shift, position.y, position.z), 0, type, 0.001);
    }
  }
});

test("a stated second and an event retain their times when a manner selects them", () => {
  const result = drawActs({
    seconds: 1, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
    statements: [
      { type: "instant", id: "fixed", at: { type: "second", second: 0.4 } },
      { type: "instant", id: "trigger", at: { type: "event", after: STAGE_START, that: { type: "after", moment: at("fixed") } } },
      AutoMovieMotionVariation.manner({
        id: "delay", body: "arm", of: ["fixed", "trigger"], shift: { time: 0.1 }, during: during(STAGE_START, null),
      }),
    ],
  });
  assert.deepEqual(result.warnings.map(({ kind, value }) => [kind, value]), [["conflict", "fixed"]]);
  assert.deepEqual(result.errors.map(({ kind, value }) => [kind, value]), [["unsupported", "trigger"]]);
  for (const id of ["fixed", "trigger"]) assertNear(result.played.second(id), 0.4, id, 1e-9);
});

test("a time shift on a condition or a manner leaves their shared instant alone", () => {
  for (const id of ["question", "other"]) {
    const result = drawActs({
      seconds: 1, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        comes("beat", STAGE_START, 0.5),
        { type: "condition", id: "question", when: { type: "moment", at: at("beat") }, that: { type: "after", moment: STAGE_START } },
        AutoMovieMotionVariation.manner({ id: "other", body: "arm", during: during(at("beat"), null), seed: 7 }),
        AutoMovieMotionVariation.manner({
          id: "delay", body: "arm", of: [id], shift: { time: 0.1 }, during: during(STAGE_START, null),
        }),
      ],
    });
    assert.deepEqual(result.errors.map(({ reason }) => reason), []);
    assert.deepEqual(result.warnings.map(({ reason }) => reason), []);
    assertNear(result.played.second("beat"), 0.5, "unselected beat", 1e-9);
  }
});

test("a selected route uses the displaced reference frame while an unrelated route keeps its origin", () => {
  const bodies = ["first", "other"].map((id, i) => placeBox({
    id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { x: i === 0 ? 0.04 : 1, y: 0, z: 0 },
  }));
  const played = playActs({
    seconds: 1, gravity: 0, bodies,
    statements: [
      ...bodies.map(({ id }) => ({
        type: "path" as const, id: id + " route", during: during(STAGE_START, at("close")), pace: { type: "eased" as const },
        course: {
          type: "route" as const, frame: onPart(id), in: { type: "world" as const },
          pieces: [{ kind: "straight" as const, length: 0.2 }], attitude: { type: "free" as const },
        },
      })),
      AutoMovieMotionVariation.manner({
        id: "ahead", body: "first", of: ["first route"], shift: { place: { x: 0.04 } }, during: during(STAGE_START, null),
      }),
    ],
    onStaging: (staging) => {
      const read = AutoMovieKinematicsStagingReading.read({ staging, rigs: readStillRigs(bodies.map((body) => ({ body }))) });
      if (!read.success) assert.fail(JSON.stringify(read.errors));
      const frames = read.value.statements.flatMap(({ statement }) =>
        statement.type === "path" && statement.course.type === "route" ? [statement.course.in] : []);
      assert.deepEqual(frames, [worldAt({ ...ORIGIN, x: 0.04 }), { type: "world" }]);
    },
  });
  for (const [id, x] of [["first", 0.04], ["other", 1]] as const)
    for (const [second, z] of [[0, 0], [0.5, 0.1], [1, 0.2]] as const) {
      const p = played.frame(id, null, second).position;
      assertNear(AutoMovieGeometryMath.hypot(p.x - x, p.y, p.z - z), 0, "route", 0.001);
    }
});

test.each([0, 0.25].flatMap((overlap) => [true, false].map((inside) => ({ overlap, inside }))))(
  "a free draw protects two wishes with $overlap s overlap, window inside the holds = $inside",
  ({ overlap, inside }) => {
    const measure = (seed: number) => {
      const play = playActs({
        seconds: 3, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
        statements: [
          after("beginDraw", STAGE_START, inside ? 1 : 0.25),
          after("endDraw", STAGE_START, inside ? 2 : 2.75),
          AutoMovieMotionPosture.show({
            id: "first", from: STAGE_START, arrives: 0.5, lasts: 1 + overlap,
            bends: [{ coordinate: { body: "arm", of: "turn" }, value: 15 }],
          }),
          AutoMovieMotionPosture.show({
            id: "second", from: STAGE_START, arrives: 1.5, lasts: 1,
            bends: [{ coordinate: { body: "arm", of: "bend" }, value: -95 }],
          }),
          AutoMovieMotionVariation.manner({
            id: "draw", body: "arm", during: during(at("beginDraw"), at("endDraw")), shift: { free: 2 }, seed,
          }),
        ],
      });
      const lift: number[] = [];
      for (const second of [0.75, 1, 1.25, 1.5, 1.5 + overlap, 1.875, 2, 2.25]) {
        if (second <= 1.5 + overlap) assertNear(play.value("arm", "turn", second), 15, "held turn", 0.5);
        if (second >= 1.5) assertNear(play.value("arm", "bend", second), -95, "held bend", 0.5);
        const value = play.value("arm", "lift", second);
        if (inside) assertNear(value, 40, "outside the draw", 0.001);
        else lift.push(value);
        const rates = (side: "left" | "right") => {
          const body = play.reader.read({ second, side, rates: true }).bodies[0];
          assert.ok(body?.type === "present" && body.rates);
          return body.rates;
        };
        const left = rates("left");
        for (const [i, rate] of rates("right").entries()) assertNear(rate, left[i]!, "joint rate", 0.01);
      }
      return lift;
    };
    const first = withStageCompiler.replay(7, measure);
    const other = withStageCompiler.replay(19, measure);
    // A single hold crossing both edges cannot acquire a new offset partway through.
    if (inside) assert.deepEqual(first, other);
    else assert.ok(first.some((angle, i) => Math.abs(angle - other[i]!) > 0.01));
  },
);
