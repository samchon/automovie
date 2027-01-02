import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieNumberSum, IAutoMovieStagingGroup, IAutoMovieStagingNumber } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, expectTypeOf, test } from "vitest";

import { SIGNS } from "../../../internal/sign/SIGNS";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionSign } from "./AutoMovieMotionSign";

const START = { from: STAGE_START, body: "a", side: "right" } as const;

/** A palm whose place counts from the chest. */
const PALM = { from: "chest", surface: "Palm" } as const;

const timesOf = (
  sign: AutoMovieMotionSign.Name | AutoMovieMotionSign.ISign,
  override: Partial<AutoMovieMotionSign.ISign.ITimes> = {},
): AutoMovieMotionSign.IResolvedTimes => ({
  passes: 0, cycle: 0.5, keep: 1, overlap: 0.2, back: 0.5,
  ...(typeof sign === "string" ? SIGNS[sign].times : sign.times),
  ...override,
});

type TwoPoses = AutoMovieMotionSign.ISign & Required<Pick<AutoMovieMotionSign.ISign, "far">>;

const onceOf = (sign: AutoMovieMotionSign.Name | AutoMovieMotionSign.ISign, override?: Partial<AutoMovieMotionSign.ISign.ITimes>) => {
  const times = timesOf(sign, override);
  assert.equal(times.passes, 0);
  assert.equal(times.ends, undefined);
  assert.equal(times.keep, 1);
  const { ends: _ends, ...once } = times;
  return { ...once, passes: 0, keep: 1 } as const;
};

const idsOf = (group: IAutoMovieStagingGroup): readonly string[] => group.statements.map(({ id }) => id);

/** The joints that the bends of a repeated sign move there and back. */
const bentOf = (group: IAutoMovieStagingGroup): readonly string[] => {
  const goals = findStatement(group, "way/bends/way/pass", "cycle").members.flatMap(({ statements }) => statements);
  return Array.from(new Set(goals.flatMap((one) => (one.type === "goal" && one.aim.type === "measure" && one.aim.measure.type === "coordinate" ? [one.aim.measure.coordinate.of] : []))));
};

/** The frame that a goal of a gesture asks for a place, and that place. */
const placed = (group: IAutoMovieStagingGroup, path: string) => {
  const { aim } = findStatement(group, path, "goal");
  assert.ok(aim.type === "frame");
  return aim;
};

/** What a declared sum of plain numbers comes to, each `by` being one more factor of the whole. */
function metresOf({ terms, by = [] }: Pick<IAutoMovieNumberSum<IAutoMovieStagingNumber>, "terms" | "by">): number {
  const total = terms.reduce((sum, { value, factor = 1 }) => {
    const factors = [value, factor].flat();
    return sum + factors.reduce<number>((all, one) => (assert.ok(typeof one === "number"), all * one), 1);
  }, 0);
  return by.reduce((all, one) => all * metresOf(one), total);
}

describe("Signs by their names", (): void => {
  test.each([8, 16] as const)("Reject incompatible sign mount timing dance and hold options, %i passes", (passes) => {
    const times = { arrives: 0.25, lasts: 0.5, back: null, cycle: 0.5, passes, keep: 1, overlap: 0.2 } as const;
    const tilt = { ...START, id: "tilt", sign: "tilt", times } as const;
    expectTypeOf<typeof tilt>().not.toExtend<AutoMovieMotionSign.IGive>();
    expectTypeOf<typeof tilt>().not.toExtend<AutoMovieMotionSign.IPhrase.ISaid>();
    const half = { sign: SIGNS.tilt, times: { ...times, passes: 0, ends: "far" } } as const;
    expectTypeOf<typeof half>().not.toExtend<AutoMovieMotionSign.IPhrase.ISaid>();
    const once = { ...times, passes: 0 } as const;
    let reads = 0;
    const sign = {
      ...SIGNS.tilt,
      get far() { ++reads; return { bends: { "head.abduction": 10 } }; },
    };
    const single = AutoMovieMotionSign.give({ ...tilt, times: once });
    assert.equal(secondsOf(single)("leaves"), 0.75);
    assert.deepEqual(AutoMovieMotionSign.give({ ...tilt, sign, times: once }), single);
    assert.equal(reads, 0);
    const repeated = AutoMovieMotionSign.give({ ...tilt, sign });
    assert.equal(reads, 1);
    assert.equal(secondsOf(repeated)("leaves"), 0.75 + passes * 0.5);
    assert.deepEqual(AutoMovieMotionSign.give({ ...tilt, times: once }), single);
    assert.equal(reads, 1);
  });

  test.each([8, 16])("Compress repeated sign visits without losing tails or far only fingers, %i passes", (passes) => {
    let places = 0, fingers = 0;
    const place = (out: number) => ({ ...PALM, out, up: 0.1, ahead: 0.4, fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 } });
    const sign: TwoPoses = {
      near: { lead: { get at() { ++places; return place(0.2); } } },
      far: { lead: {
        get at() { ++places; return place(0.4); },
        fingers: { get Index() { ++fingers; return [70, 60, 40] as const; } },
      } },
      times: { arrives: 0.25, passes, cycle: 0.5, ends: "far", lasts: 0.25, back: 0.25 },
    };
    const give = () => AutoMovieMotionSign.give({ ...START, id: "curls", sign, times: timesOf(sign) });
    const group = give();
    const strokes = idsOf(findStatement(group, "way/strokes", "group")).filter((id) => /^stroke\d+$/.test(id));
    assert.deepEqual([places, fingers, strokes.length], [2, 1, 2]);
    assert.deepEqual(findStatement(group, "way/sways/way/pass", "cycle").until, { type: "passes", count: passes });
    assert.equal(idsOf(findStatement(group, "way/strokes/way", "group")).some((id) => id.startsWith("shape")), false);
    assert.deepEqual(findStatement(group, "way/leadShape/arrival", "instant").bounds?.at(-1)?.after, at("@Sign/strokes/stroke1"));
    const second = secondsOf(group);
    assert.equal(second("way/leadShape/arrival"), 0.5);
    assert.equal(second("way/leadShape/end"), 0.75 + passes * 0.5);
    assert.equal(second("way/tail/stroke0"), 0.5 + passes * 0.5);
    assert.equal(second("end"), 1 + passes * 0.5);
    assert.deepEqual(give(), group);
    assert.deepEqual([places, fingers], [4, 2]);
  });

  test("a drawn quantity of a sign has one name at every visit and in both hands", (): void => {
    const palm = (out: number, up: number, ahead: number) => ({
      ...PALM, out: drawnAbout(out), up: drawnAbout(up), ahead: drawnAbout(ahead), fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 },
    });
    const times = { arrives: 0.25, passes: 3, ends: "far", lasts: 0.25, back: 0.25, cycle: 0.5, keep: 1, overlap: 0.2 } as const;
    assert.deepEqual(sharedDraws(AutoMovieMotionSign.give({
      ...START, id: "waves", times: { ...times, keep: drawnAbout(0.7) },
      sign: {
        near: { lead: { at: palm(0.2, 0.1, 0.4), fingers: { Index: [drawnAbout(10), drawnAbout(20), drawnAbout(30), drawnAbout(5)] } }, bends: { "head.abduction": drawnAbout(4) } },
        far: { lead: { at: palm(0.3, 0.15, 0.45), fingers: { Index: [drawnAbout(70), drawnAbout(60), drawnAbout(40), drawnAbout(6)] } }, bends: { "head.abduction": drawnAbout(-8) } },
        both: true, face: { smile: drawnAbout(0.6) }, times: { arrives: 0.25, lasts: 0.25 },
      },
    })), new Map([
      [0.2, "@Sign/near0.lead.out"], [0.1, "@Sign/near0.lead.up"], [0.4, "@Sign/near0.lead.ahead"],
      [10, "@Sign/near0.lead.Index.base"], [20, "@Sign/near0.lead.Index.middle"], [30, "@Sign/near0.lead.Index.end"], [5, "@Sign/near0.lead.Index.spread"],
      [0.3, "@Sign/far0.lead.out"], [0.15, "@Sign/far0.lead.up"], [0.45, "@Sign/far0.lead.ahead"],
      [70, "@Sign/far0.lead.Index.base"], [60, "@Sign/far0.lead.Index.middle"], [40, "@Sign/far0.lead.Index.end"], [6, "@Sign/far0.lead.Index.spread"],
      [4, "@Sign/near0.bend0"], [-8, "@Sign/far0.bend0"], [0.6, "@Sign/face0.0"], [0.7, "@Sign/keep0"],
    ]));
    // The group `way` has the label of the act around it, so its statements reach the period of that act through `..`.
    const drawn = AutoMovieMotionSign.give({
      ...START, id: "waves", times: { ...times, cycle: drawnAbout(0.5) },
      sign: {
        near: { lead: { fingers: { Index: [10, 20, 30] } } }, far: { lead: { fingers: { Index: [70, 60, 40] } } },
        times: { arrives: 0.25, lasts: 0.25 },
      },
    });
    assert.deepEqual(sharedDraws(drawn.statements.filter(({ type }) => type === "instant")), new Map([[0.5, "@Sign/cycle0"]]));
    assert.deepEqual(sharedDraws(findStatement(drawn, "way", "group")), new Map([[0.5, "@Sign/../cycle0"]]));
  });

  test.each([8, 16])("Declare sign channel inheritance and return decay explicitly, %i passes", (passes) => {
    let reads = 0;
    const times = { arrives: 0.25, passes, cycle: 0.5, ends: "far", lasts: 0.25, back: 0.25, keep: 1, overlap: 0.2 } as const;
    const phrase = (degrees: number) => AutoMovieMotionSign.phrase({
      ...START, id: "counted",
      signs: [
        { sign: {
          near: { bends: { get ["neck.flexion"]() { ++reads; return degrees; } }, lead: { fingers: { Index: [10, 20, 30] } } },
          far: { bends: { "head.flexion": 7 } }, times,
        }, times },
        { sign: {
          near: { bends: { "head.flexion": 6 } },
          far: { bends: { "head.flexion": -4 }, other: { fingers: { Middle: [40, 50, 60] } } }, times,
        }, times: { ...times, keep: 0.75 } },
      ],
    });
    const first = phrase(3);
    const old = reads;
    const changed = phrase(5);
    assert.notDeepEqual(first, changed);
    assert.deepEqual(phrase(3), first);
    assert.equal(reads, old * 3);
    assert.equal(old, 1);
    for (const [group, angle] of [[first, 3], [changed, 5]] as const) {
      const steady = findStatement(group, "way/shows/way/plays", "keys");
      assert.deepEqual(steady.keys.map(({ values }) => values.map(({ of }) => of)), steady.keys.map(() => ["neck"]));
      assert.deepEqual(steady.keys.map(({ values }) => numberOf(values[0]!.value)), [0, angle, angle, 0, 0, 0]);
      // One curve keys every visit of both signs, so the head never leaves one statement for another.
      const { keys, pace } = findStatement(group, "way/changes/way/plays", "keys");
      assert.deepEqual(pace, { type: "keyed" });
      assert.deepEqual(keys.map(({ values }) => values.map(({ of, axis }) => [of, axis])), keys.map(() => [["head", "flexion"]]));
      const head = keys.map(({ values }) => values[0]!.value);
      // A sign visits both poses once more than its passes and then rests in the far one.
      const visits = 2 * passes + 2;
      assert.equal(head.length, 1 + 2 * (visits + 1) + 1);
      assert.deepEqual([head[0], head.at(-1)], [0, 0]);
      const second = secondsOf(group);
      for (let i = 0; i < visits; i++) {
        const [first, next] = [1 + i, 1 + visits + 1 + i] as const;
        assert.deepEqual(head[first], i % 2 === 0 ? 0 : { type: "sum", terms: [{ value: 7, factor: [] }] });
        const power = Math.floor(i / 2);
        assert.deepEqual(head[next], {
          type: "sum", terms: [{ value: i % 2 === 0 ? 6 : -4, factor: [] }],
          ...(power === 0 ? {} : { by: [{ terms: [{ value: 0.75 }], power }] }),
        });
        assert.equal(second(`way/changes/key${first}`), 0.25 + i * 0.25);
        assert.equal(second(`way/changes/key${next}`), 1 + passes * 0.5 + i * 0.25);
      }
      for (const rest of [1 + visits, 2 + 2 * visits]) assert.deepEqual(head[rest], head[rest - 1]);
      assert.equal(second(`way/changes/key${1 + visits}`), second("leaves0"));
      assert.equal(second(`way/changes/key${2 + 2 * visits}`), second("leaves1"));
      assert.equal(second("end"), 1.75 + passes);
    }
  });

  test.each([8, 16])("another sign can move the neck without freeing it during %i head cycles", (passes) => {
    const times = { arrives: 0.25, passes, cycle: 0.5, ends: "far", lasts: 0.25, back: 0.25, keep: 1, overlap: 0.2 } as const;
    const head = { sign: { near: { bends: { "neck.flexion": 3 } }, far: { bends: { "head.flexion": 7 } }, times }, times };
    const neck = { sign: { near: {}, far: { bends: { "neck.flexion": 5 } }, times }, times };
    for (const side of ["left", "right"] as const) {
      const say = (signs: AutoMovieMotionSign.IPhrase["signs"]) =>
        AutoMovieMotionSign.phrase({ ...START, id: "nod", side, signs });
      const before = say([head, head]);
      for (const signs of [[head, neck], [neck, head]] as const) {
        const phrase = say(signs);
        const second = secondsOf(phrase);
        const { body, keys } = findStatement(phrase, "way/shows/way/plays", "keys");
        assert.equal(body, "a");
        assert.ok(!idsOf(findStatement(phrase, "way", "group")).includes("changes"));
        const visits = 2 * passes + 2;
        for (const [index, sign] of signs.entries()) {
          const first = 1 + index * (visits + 1);
          for (let i = 0; i <= visits; i++) {
            // Both joints have a value at every key. The one this sign does not move keeps its own.
            const values = Object.fromEntries(keys[first + i]!.values.map(({ of, axis, value }) => [`${of}.${axis}`, numberOf(value)]));
            const far = i % 2 === 1 || i === visits;
            assert.deepEqual(values, sign === head
              ? { "neck.flexion": 3, "head.flexion": far ? 7 : 0 }
              : { "neck.flexion": far ? 5 : 0, "head.flexion": 0 }, `sign ${index} at visit ${i}`);
          }
          const last = second(`way/shows/key${first + visits - 1}`);
          assert.equal(second(`way/shows/key${first}`), second("shown" + index));
          assert.equal(last - second("shown" + index), (passes + 0.5) * times.cycle);
          assert.equal(second("leaves" + index) - last, times.lasts);
        }
      }
      assert.deepEqual(say([head, head]), before);
    }
  });

  test.each([8, 16])("Require a palm direction on the matching point variant, %i calls", (count) => {
    const missing = {
      ...START, id: "points", with: "palm", toward: { type: "body", body: "target" },
      arrives: 0.5, lasts: 0.5, back: null, within: { aim: 3 },
    } as const;
    let reads = 0;
    for (let i = 0; i < count; i++) {
      const shift = { x: i % 2, y: 1, z: 0 };
      const act = AutoMovieMotionSign.point(i % 4 === 0
        ? { ...missing, with: "index" }
        : { ...missing, palmUp: { get shift() { ++reads; return shift; }, within: 45 } });
      const way = findStatement(act, "way", "group");
      assert.equal(way.statements.filter(({ id }) => id === "aims1").length, i % 4 === 0 ? 0 : 1);
      if (i % 4 === 0) continue;
      const { aim } = findStatement(act, "way/aims1/way/points", "goal");
      assert.ok(aim.type === "measure" && aim.measure.type === "angle" && aim.measure.b.type === "aimed");
      assert.ok(aim.measure.b.toward.type === "offset");
      assert.deepEqual(aim.measure.b.toward.shift, shift);
    }
    assert.equal(reads, count * 3 / 4);
    expectTypeOf<typeof missing>().not.toExtend<AutoMovieMotionSign.IPoint>();
    const untyped = AutoMovieMotionSign.point(JSON.parse(JSON.stringify(missing)));
    const { aim } = findStatement(untyped, "way/aims1/way/points", "goal");
    assert.ok(aim.type === "measure" && aim.measure.type === "angle" && aim.measure.b.type === "aimed");
    assert.ok(aim.measure.b.toward.type === "offset" && aim.measure.b.toward.shift === undefined);
  });

  test.each([8, 16])("a changing partner reuses the fixed leading hand for %i passes", (passes) => {
    let fixed = 0, changing = 0;
    const sign: TwoPoses = {
      near: {
        lead: { fingers: { get Index() { ++fixed; return [10, 20, 30] as const; } } },
        other: { fingers: { Index: [20, 20, 20] } },
      },
      far: { other: { fingers: { get Index() { ++changing; return [70, 60, 30] as const; } } } },
      times: { arrives: 0.3, passes, cycle: 0.4, lasts: 0.2, back: 0.3, ends: "far" },
    };
    const show = () => AutoMovieMotionSign.give({ ...START, id: "mixed", sign, times: timesOf(sign) });
    const first = show();
    const cycle = findStatement(first, "way/fingers/way/pass", "cycle");
    assert.deepEqual(cycle.until, { type: "passes", count: passes });
    findStatement(first, "way/tail", "group");
    assert.deepEqual(show(), first);
    assert.deepEqual([fixed, changing], [2, 2]);
  });

  test.each(["left", "right"] as const)("a pointing thumb shows the %s hand at chest height without fixing its reach", (side) => {
    const group = AutoMovieMotionSign.point({
      ...START, side, id: "points", with: "thumb", toward: { type: "body", body: "target" },
      arrives: 0.5, lasts: 0.5, back: 0.5, within: { aim: 3 },
    });
    const { aim, when } = findStatement(group, "way/places0x0/way/arrives", "goal");
    assert.equal(when.type, "interval");
    assert.ok(aim.type === "frame");
    assert.deepEqual(aim.frame, onPart("a", `${side}Palm`));
    assert.deepEqual(aim.in, onPart("a", "chest"));
    assert.deepEqual(aim.hold, {
      x: { type: "open" }, z: { type: "open" },
      turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
    });
    const held = findStatement(group, "way/aims0/way/points", "goal");
    assert.ok(held.aim.type === "measure" && held.aim.measure.type === "angle");
    assert.ok(held.aim.measure.b.type === "aimed");
    assert.deepEqual(held.aim.measure.b.toward, { type: "body", body: "target" });
  });

  test("pointing with an open palm aims world-up via an aligned palm frame", (): void => {
    const group = AutoMovieMotionSign.point({
      ...START, id: "points", with: "palm", toward: { type: "body", body: "target" }, arrives: 0.5, lasts: 0.5, back: 0.5, within: { aim: 3 }, palmUp: { shift: { x: 0, y: 1, z: 0 }, within: 45 },
    });
    const goal = findStatement(group, "way/aims1/way/points", "goal");
    assert.ok(goal.aim.type === "measure");
    assert.ok(goal.aim.measure.type === "angle");
    assert.ok(goal.aim.measure.b.type === "aimed");
    assert.deepEqual(goal.aim.measure.b.toward, {
      type: "offset",
      from: { type: "aligned", place: onPart("a", "rightPalm"), attitude: { type: "world" } },
      by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      shift: { x: 0, y: 1, z: 0 },
    });
  });

  test("crossFingers joins the middle pad onto the index pad by skin contact", (): void => {
    const meets = SIGNS.crossFingers.near.meets;
    assert.ok(meets !== undefined && meets.length === 1);
    assert.equal(meets[0]!.end, "leadMiddlePad");
    assert.equal(meets[0]!.on, "leadIndexPad");

    const group = AutoMovieMotionSign.give({ ...START, id: "cross", sign: "crossFingers", times: onceOf("crossFingers") });
    const contact = findStatement(group, "way/meetsx0/way/holds", "relation");
    assert.equal(contact.meet, "frames");
    assert.deepEqual(contact.a, onPart("a", "rightIndexPad"));
    assert.deepEqual(contact.b, facing(onPart("a", "rightMiddlePad")));
  });

  test("a palm holds its roll and finger pads face each other until requested otherwise", () => {
    const show = (rolls?: boolean, alike?: boolean) => {
      const times = onceOf("thumbUp", { lasts: 0.3 });
      const sign = {
        near: {
          lead: { at: {
            ...PALM, out: 0.2, up: 0.1, ahead: 0.4, fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 },
            ...(rolls === undefined ? {} : { rolls }),
          } },
          meets: [{ end: "leadMiddlePad", on: "leadIndexPad", ...(alike === undefined ? {} : { alike }) }],
        },
        times: { arrives: times.arrives, lasts: times.lasts },
      };
      return AutoMovieMotionSign.give({ ...START, id: "shows", sign, times });
    };
    const ordinary = show();
    assert.deepEqual(ordinary, show(false, false));
    const turn = (group: IAutoMovieStagingGroup) => placed(group, "way/strokes/way/places0x0/way/arrives").hold?.turnY;
    const pad = (group: IAutoMovieStagingGroup) => findStatement(group, "way/meetsx0/way/holds", "relation").a;
    const rolling = show(true, false);
    const parallel = show(false, true);
    assert.equal(turn(ordinary)?.type, "bounded");
    assert.deepEqual(turn(rolling), { type: "open" });
    assert.deepEqual(turn(parallel), turn(ordinary));
    assert.deepEqual(pad(ordinary), onPart("a", "rightIndexPad"));
    assert.deepEqual(pad(rolling), pad(ordinary));
    assert.deepEqual(pad(parallel), facing(onPart("a", "rightIndexPad")));
  });

  test("binds an instant reference in times.lasts to leaves", (): void => {
    const group = AutoMovieMotionSign.give({ ...START, id: "shows", sign: "thumbUp", times: onceOf("thumbUp", { lasts: at("cue") }) });
    assert.deepEqual(findStatement(group, "leaves", "instant").bounds?.at(-1), { after: at("cue"), least: 0, most: 0 });
  });

  test("a sign that comes back fades by one more authored share each time and is mirrored for a right hand, both as declared factors", (): void => {
    const shake = AutoMovieMotionSign.give({ ...START, id: "shakes", sign: "shake", times: timesOf("shake") });
    const { keys } = findStatement(shake, "way/shows/way/plays", "keys");
    assert.deepEqual(keys.map(({ values }) => values.find(({ of }) => of === "head")?.value), [
      0,
      { type: "sum", terms: [{ value: 10, factor: [-1] }] },
      { type: "sum", terms: [{ value: -10, factor: [-1] }] },
      { type: "sum", terms: [{ value: 10, factor: [-1] }], by: [{ terms: [{ value: 0.8 }], power: 1 }] },
      { type: "sum", terms: [{ value: -10, factor: [-1] }], by: [{ terms: [{ value: 0.8 }], power: 1 }] },
      { type: "sum", terms: [{ value: 10, factor: [-1] }], by: [{ terms: [{ value: 0.8 }], power: 2 }] },
      0,
    ]);
  });

  test("a sign that ends far leaves after its passes and half a cycle, which stay a declared sum", (): void => {
    const cut = AutoMovieMotionSign.give({ ...START, id: "cuts", sign: "cutTake", times: timesOf("cutTake") });
    const after = findStatement(cut, "leaves", "instant").bounds?.[0]?.after;
    assert.ok(after?.type === "instant");
    assert.deepEqual(after.offset, { type: "sum", terms: [{ value: 0.54, factor: 2 }, { value: 0.54, factor: 0.5 }] });
  });

  test("lowers signs that repeat into verified goal cycles and keeps interval holds", (): void => {
    const wave = AutoMovieMotionSign.give({ ...START, id: "waves", sign: "wave", times: timesOf("wave") });
    const waveCycle = findStatement(wave, "way/sways/way/pass", "cycle");
    assert.deepEqual(waveCycle.until, { type: "passes", count: 3 });
    assert.deepEqual(waveCycle.period, { least: 0.38, most: 0.38 });
    // A hold after the cycles spans the whole interval from their end until the hand leaves.
    assert.equal(findStatement(wave, "way/holds/way/places0x0/way/arrives", "goal").when.type, "interval");

    // Oscillating fingers and bends must emit verified `goal`s inside `cycle` (never downgraded to `base`).
    const beckon = AutoMovieMotionSign.give({ ...START, id: "beckons", sign: "beckon", times: timesOf("beckon") });
    findStatement(beckon, "way/sways/way/pass", "cycle");
    const beckonFingers = findStatement(beckon, "way/fingers/way/pass", "cycle");
    assert.deepEqual(beckonFingers.until, { type: "passes", count: 2 });
    assert.ok(beckonFingers.members[0]!.statements.some((statement) => statement.type === "goal"));
    assert.equal(beckonFingers.members[0]!.statements.some((statement) => statement.type === "base"), false);

    const cut = AutoMovieMotionSign.give({ ...START, id: "cuts", sign: "cutTake", times: timesOf("cutTake") });
    assert.deepEqual(findStatement(cut, "way/sways/way/pass", "cycle").until, { type: "passes", count: 2 });
    findStatement(cut, "way/tail", "group");
  });

  test("a face that stays is held through the passes of a nod until the sign leaves", (): void => {
    const nods = AutoMovieMotionSign.give({
      ...START, id: "nods", sign: "nod", times: timesOf("nod", { passes: 2, keep: 1, lasts: 0, back: 0.3 }), face: { mouthSmileLeft: 0.5 },
    });
    const cycle = findStatement(nods, "way/bends/way/pass", "cycle");
    assert.deepEqual(cycle.until, { type: "passes", count: 2 });
    assert.ok(cycle.members[0]!.statements.some((statement) => statement.type === "goal"));
    assert.equal(cycle.members[0]!.statements.some((statement) => statement.type === "base"), false);
    // Two cycles of 0.4 s after the sign is there.
    assert.deepEqual(findStatement(nods, "leaves", "instant").bounds?.[0]?.after, at("@Sign/shown", { type: "sum", terms: [{ value: 0.4, factor: 2 }] }));
    const { keys } = findStatement(nods, "way/shows/way/plays", "keys");
    assert.deepEqual(keys.map(({ values }) => values.map(({ of, value }) => [of, value])), [0, 0.5, 0.5, 0].map((value) => [["mouthSmileLeft", value]]));
    assert.deepEqual(findStatement(nods, "way/shows/key2", "instant").bounds?.at(-1)?.after, at("@Sign/leaves"));
  });

  test.each([false, true])("a periodic gesture reads each fixed hand once and preserves a changing tail, both %s", (both) => {
    const place = { ...PALM, out: 0.2, up: 0.1, ahead: 0.4, fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 } } as const;
    const show = (vary: boolean) => {
      let reads = 0;
      const sign: TwoPoses = {
        near: { lead: { at: place, fingers: { get Index() { ++reads; return [10, 20, 30] as const; } } } },
        far: { lead: { at: { ...place, out: 0.4 }, ...(vary ? { fingers: { Index: [70, 80, 40] as const } } : {}) } },
        times: { arrives: 0.3, passes: 3, cycle: 0.4, lasts: 0.2, back: 0.3, ends: "far" },
      };
      const group = AutoMovieMotionSign.give({ ...START, id: "sways", sign, both, times: timesOf(sign) });
      const ids = idsOf(findStatement(group, "way", "group"));
      assert.ok(ids.includes("tail"));
      assert.equal(ids.includes("shape"), !vary);
      assert.equal(ids.includes("fingers"), vary);
      assert.deepEqual(findStatement(group, "way/sways/way/pass", "cycle").until, { type: "passes", count: 3 });
      return { group, reads };
    };
    const fixed = show(false), changing = show(true), repeat = show(false);
    assert.deepEqual(repeat.group, fixed.group);
    assert.deepEqual([fixed.reads, changing.reads, repeat.reads], [1, 1, 1]);
  });

  test.each([0, 0.35])("fingers and bends that go there and back set out by the authored share %d before they arrive", (overlap): void => {
    const sign: TwoPoses = {
      near: { lead: { fingers: { Index: [10, 10, 10] } }, bends: { "head.flexion": 6 } },
      far: { lead: { fingers: { Index: [70, 70, 40] } }, bends: { "head.flexion": -4 } },
      times: { arrives: 0.3, passes: 2, cycle: 0.4, lasts: 0, back: 0.3 },
    };
    const group = AutoMovieMotionSign.give({ ...START, id: "taps", sign, times: { ...timesOf(sign), overlap } });
    for (const [id, channels] of [["fingers", 3], ["bends", 1]] as const) {
      const goals = findStatement(group, `way/${id}/way/pass`, "cycle").members.flatMap(({ statements }) =>
        statements.filter((one) => one.type === "goal"));
      // Each channel goes to the far pose, which opens the pass, and then to the near one.
      assert.deepEqual(goals.map(({ approach }) => approach?.overlap), [
        ...Array.from({ length: channels }, () => undefined), ...Array.from({ length: channels }, () => overlap),
      ], id);
    }
  });

  test("anchors holds after fingers/end on custom finger-only periodic signs without hand places", (): void => {
    const fingerOnly: TwoPoses = {
      near: { lead: { fingers: { Index: [10, 10, 10] } } },
      far: { lead: { fingers: { Index: [70, 70, 40] } } },
      times: { arrives: 0.3, passes: 2, cycle: 0.4, lasts: 0.2, back: 0.3 },
    };
    const group = AutoMovieMotionSign.give({ ...START, id: "taps", sign: fingerOnly, times: timesOf(fingerOnly) });
    assert.equal(idsOf(findStatement(group, "way", "group")).includes("sways"), false);
    findStatement(group, "way/fingers/way/pass", "cycle");
    assert.deepEqual(findStatement(group, "way/holds/begin", "instant").bounds?.map(({ after }) => after), [at("@Sign/fingers/end")]);
  });

  test("keeps custom periodic signs on the flat strokes path when far sets fingers that near omits", (): void => {
    const farOnlyFingers: TwoPoses = {
      near: { lead: {} },
      far: { lead: { fingers: { Index: [70, 70, 40] } } },
      times: { arrives: 0.3, passes: 2, cycle: 0.4, lasts: 0, back: 0.3 },
    };
    const group = AutoMovieMotionSign.give({ ...START, id: "curls", sign: farOnlyFingers, times: timesOf(farOnlyFingers) });
    assert.equal(idsOf(findStatement(group, "way", "group")).some((id) => id === "sways" || id === "fingers"), false);
    // The far pose shapes the hand first, and nothing opens it again before the sign leaves.
    assert.equal(idsOf(findStatement(group, "way/strokes/way", "group")).some((id) => id.startsWith("shape")), false);
    assert.deepEqual(findStatement(group, "way/leadShape/arrival", "instant").bounds?.at(-1)?.after, at("@Sign/strokes/stroke1"));
  });

  test("a hand that keeps its shape through three poses is told it once, and one that changes it at each pose", (): void => {
    const place = { ...PALM, out: 0.2, up: 0.1, ahead: 0.4, fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 } } as const;
    const give = (fingers?: { readonly Index: readonly [number, number, number] }) => {
      const sign: TwoPoses = {
        near: { lead: { fingers: { Index: [10, 20, 30] }, at: place } }, far: { lead: { ...(fingers === undefined ? {} : { fingers }), at: { ...place, out: 0.4 } } },
        times: { arrives: 0.3, passes: 1, cycle: 0.4, lasts: 0.2, back: 0.3 },
      };
      return AutoMovieMotionSign.give({ ...START, id: "sways", sign, times: timesOf(sign) });
    };
    const shapes = (group: IAutoMovieStagingGroup): readonly string[] => idsOf(findStatement(group, "way/strokes/way", "group")).filter((id) => id.startsWith("shape"));
    const [keeps, changes] = [give(), give({ Index: [70, 80, 40] })];
    assert.deepEqual(shapes(keeps), []);
    // The three joints of the one finger, from the first pose until the sign leaves.
    const { statements } = findStatement(keeps, "way/leadShape/way", "group");
    assert.equal(statements.length, 3);
    for (const one of statements) assert.ok(one.type === "goal" && one.when.type === "interval");
    assert.deepEqual(shapes(changes), ["shape0", "shape1", "shape2"]);
    assert.equal(idsOf(findStatement(changes, "way", "group")).includes("leadShape"), false);
  });

  test("both poses that state a shape are followed as they are stated, also where the shapes are the same", (): void => {
    const [place, shape] = [{ ...PALM, out: 0.2, up: 0.1, ahead: 0.4, fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 } }, { Index: [10, 20, 30] }] as const;
    const sign: TwoPoses = {
      near: { lead: { fingers: shape, at: place } }, far: { lead: { fingers: shape, at: { ...place, out: 0.4 } } },
      times: { arrives: 0.3, passes: 1, cycle: 0.4, lasts: 0.2, back: 0.3 },
    };
    const group = AutoMovieMotionSign.give({ ...START, id: "sways", sign, times: timesOf(sign) });
    assert.deepEqual(idsOf(findStatement(group, "way/strokes/way", "group")).filter((id) => id.startsWith("shape")), ["shape0", "shape1", "shape2"]);
    assert.equal(idsOf(findStatement(group, "way", "group")).includes("leadShape"), false);
  });

  test("a bend of the far pose goes there and back also where it is the same as the near one", (): void => {
    const sign: TwoPoses = {
      near: { bends: { "head.flexion": 6, "neck.flexion": 4 } }, far: { bends: { "head.flexion": 6 } },
      times: { arrives: 0.3, passes: 2, cycle: 0.4, lasts: 0, back: 0.3 },
    };
    const group = AutoMovieMotionSign.give({ ...START, id: "nods", sign, times: timesOf(sign) });
    assert.deepEqual(bentOf(group), ["head"]);
    const { keys } = findStatement(group, "way/shows/way/plays", "keys");
    for (const { values } of keys) assert.deepEqual(values.map(({ of }) => of), ["neck"]);
  });

  test("a plea sways its clasped hands and its chest, and the clasp and the rest of the body stay", (): void => {
    const pleads = AutoMovieMotionSign.give({ ...START, id: "pleads", sign: "plead", times: timesOf("plead") });
    const ids = idsOf(findStatement(pleads, "way", "group"));
    assert.ok(ids.includes("sways") && ids.includes("shape") && !ids.includes("fingers"), ids.join(" "));
    assert.deepEqual(bentOf(pleads), ["chest"]);
  });

  test("the other hand does what the leading one does where both are asked for, and each goes home to where it stood", (): void => {
    const [stood, toward] = [{ ...STAGE_START, offset: 0.1 }, worldAt({ x: 0, y: 1.5, z: 2 })];
    const give = (both: boolean) => AutoMovieMotionSign.give({ ...START, id: "thumbs", stood, toward, both, sign: "thumbUp", times: onceOf("thumbUp") });
    assert.deepEqual(idsOf(findStatement(give(false), "way/strokes/way", "group")).filter((id) => /^(places|returns)/.test(id)), ["places0x0", "returns0"]);
    const both = give(true);
    for (const [index, side] of ["right", "left"].entries()) {
      const palm = onPart("a", `${side}Palm`);
      assert.deepEqual(placed(both, `way/strokes/way/places0x${index}/way/arrives`).frame, palm);
      const home = placed(both, `way/strokes/way/returns${index}/way/arrives`);
      assert.deepEqual(home.frame, palm);
      assert.ok(home.in?.type === "held" && home.in.at.type === "instant");
      assert.equal(home.in.at.offset, 0.1);
    }
    for (const eye of ["leftEye", "rightEye"]) {
      const { aim } = findStatement(both, `way/eyes/way/${eye}/way/points`, "goal");
      assert.ok(aim.type === "measure" && aim.measure.type === "angle" && aim.measure.b.type === "aimed");
      assert.deepEqual(aim.measure.b.toward, { ...toward, shared: "@Sign/toward" });
    }
  });

  test.each([8, 16])("the return reuses the hands named only by touches in %i signs", (count) => {
    for (const back of [null, 0.3, null]) {
      let reads = 0;
      const one = (i: number): AutoMovieMotionSign.IPhrase.ISaid => ({
        sign: {
          near: { get meets() {
            ++reads;
            return [{ end: i === count - 1 ? "leadPalm" : "otherPalm", on: "chest" }];
          } },
          times: { arrives: 0.2, lasts: 0.3 },
        },
        times: { arrives: 0.2, lasts: 0.3, cycle: 0.5, keep: 1, overlap: 0, passes: 0, back },
      });
      const group = AutoMovieMotionSign.phrase({
        ...START, id: "touch", signs: [one(0), ...Array.from({ length: count - 1 }, (_, i) => one(i + 1))],
      });
      const way = findStatement(group, "way", "group");
      assert.equal(idsOf(way).filter((name) => name.startsWith("meets")).length, count);
      const homes = idsOf(way).filter((name) => name.startsWith("returns"));
      assert.deepEqual(homes.map((id) => placed(way, `${id}/way/arrives`).frame),
        back === null ? [] : [onPart("a", "rightPalm"), onPart("a", "leftPalm")]);
      assert.ok(reads <= count * 3, `Read the touches ${reads} times for ${count} signs`);
    }
  });

  test.each([false, true])("a final tilt returns the raised palms to where they stood exactly once (both %s)", (both): void => {
    const stood = { ...STAGE_START, offset: 0.1 };
    const phrase = (back: number | null) => AutoMovieMotionSign.phrase({
      ...START, id: "asks", stood,
      signs: [
        { sign: "raiseHand", both, times: onceOf("raiseHand") },
        { sign: "tilt", times: { ...onceOf("tilt"), back } },
      ],
    });
    for (const back of [null, 0.3]) {
      const act = phrase(back);
      const second = secondsOf(act);
      const returns = idsOf(findStatement(act, "way", "group")).filter((id) => id.startsWith("returns"));
      assert.deepEqual(returns, back === null ? [] : both ? ["returns0", "returns1"] : ["returns0"]);
      assert.ok(Math.abs(second("end") - second("leaves1") - (back ?? 0)) < 1e-12);
      for (const [index, id] of returns.entries()) {
        const home = placed(act, `way/${id}/way/arrives`);
        const palm = onPart("a", index === 0 ? "rightPalm" : "leftPalm");
        assert.deepEqual(home.frame, palm);
        assert.ok(home.in?.type === "held" && home.in.at.type === "instant");
        assert.deepEqual(home.in.frame, palm);
        assert.equal(home.in.at.offset, stood.offset);
        assert.equal(second(`way/${id}/begin`), second("leaves1"));
        assert.equal(second(`way/${id}/end`), second("end"));
      }
    }
  });

  test.each([16, 32])("a damped nod keeps one attenuation per key for %i passes", (passes): void => {
    const sign: TwoPoses = {
      near: { bends: { "head.flexion": 5 } }, far: { bends: { "head.flexion": -5 } },
      times: { arrives: 0.25, passes, cycle: 0.5, keep: 0.7, lasts: 0.25, back: 0.25 },
    };
    const act = AutoMovieMotionSign.give({ ...START, id: "nods", sign, times: timesOf(sign) });
    const { keys } = findStatement(act, "way/shows/way/plays", "keys");
    assert.equal(keys.length, 2 * passes + 4);
    let factors = 0;
    for (const [index, { values }] of keys.slice(1, -1).entries()) {
      const value = values.find(({ of }) => of === "head")!.value;
      const visit = Math.min(index, 2 * passes);
      const expected = (visit % 2 === 0 ? 5 : -5) * AutoMovieGeometryMath.pow(0.7, Math.floor(visit / 2));
      assert.ok(Math.abs(numberOf(value) - expected) < 1e-12, `nod at key ${index}`);
      JSON.stringify(value, (_, field) => {
        if (field === 0.7) ++factors;
        return field;
      });
    }
    assert.equal(factors, 2 * passes);
    assert.equal(secondsOf(act)("end"), 0.75 + passes * 0.5);
  });

  test("a counted nod reads the two authored bends independently of its pass count", (): void => {
    const counts = [8, 16, 32].map((passes) => {
      let reads = 0;
      const sign: TwoPoses = {
        near: { bends: { get ["head.flexion"]() { ++reads; return 5; } } },
        far: { bends: { get ["head.flexion"]() { ++reads; return -5; } } },
        times: { arrives: 0.25, passes, cycle: 0.5, lasts: 0, back: 0.25 },
      };
      const act = AutoMovieMotionSign.give({ ...START, id: "nods", sign, times: timesOf(sign) });
      assert.deepEqual(findStatement(act, "way/bends/way/pass", "cycle").until, { type: "passes", count: passes });
      assert.deepEqual(bentOf(act), ["head"]);
      assert.equal(secondsOf(act)("end"), 0.5 + 0.5 * passes);
      assert.ok(reads > 0);
      return reads;
    });
    assert.deepEqual(counts, counts.map(() => counts[0]));
  });

  test("the signs of a phrase come one after the other, and only a sign with a hand moves one", (): void => {
    const says = AutoMovieMotionSign.phrase({
      ...START, id: "says",
      signs: [{ sign: "thumbUp", times: onceOf("thumbUp", { arrives: 0.4, lasts: 0.4, back: 0.3 }) }, { sign: "nod", times: timesOf("nod", { arrives: 0.3, passes: 0, lasts: 0.3, back: 0.3 }) }],
    });
    const moments = says.statements.flatMap((one) => {
      const [bound] = one.type === "instant" ? one.bounds ?? [] : [];
      return bound?.after.type === "instant" ? [[one.id, bound.after.id, bound.prefers]] : [];
    });
    assert.deepEqual(moments.slice(1), [
      ["shown0", "@Sign/begin", 0.4], ["leaves0", "@Sign/shown0", 0.4], ["shown1", "@Sign/leaves0", 0.3], ["leaves1", "@Sign/shown1", 0.3], ["end", "@Sign/leaves1", 0.3],
    ]);
    assert.deepEqual(idsOf(findStatement(says, "way", "group")).filter((id) => id.startsWith("strokes")), ["strokes0"]);
  });

  test.each([["index", "rightIndexTip"], ["gun", "rightIndexTip"], ["thumb", "rightThumbTip"], ["palm", "rightPalm"]] as const)("pointing with the %s aims its own end at the place", (by, end): void => {
    const target = worldAt({ x: 0.4, y: 1.4, z: 2 });
    const points = AutoMovieMotionSign.point({
      ...START, id: "points", toward: target, arrives: 0.4, lasts: 0.4, back: null, within: { aim: 4 },
      ...(by === "palm" ? { with: by, palmUp: { shift: { x: 0, y: 1, z: 0 }, within: 45 } } : { with: by }),
    });
    const { aim } = findStatement(points, "way/aims0/way/points", "goal");
    assert.ok(aim.type === "measure" && aim.measure.type === "angle" && aim.measure.b.type === "aimed");
    assert.deepEqual([aim.measure.a, aim.measure.b.toward, aim.within], [onPart("a", end), target, { least: 0, most: 4 }]);
    // Only a palm has an upper side to turn up, and with no way back the hand stays.
    const ids = idsOf(findStatement(points, "way", "group"));
    assert.deepEqual([ids.includes("aims1"), ids.includes("returns0")], [by === "palm", false]);
  });

  test("passes=0 without ends emits no far-only shape or dangling stroke1 reference", (): void => {
    let reads = 0;
    const place = { ...PALM, out: 0.2, up: 0.1, ahead: 0.4, fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 } } as const;
    const withFar: TwoPoses = {
      near: { lead: { at: place } },
      get far(): AutoMovieMotionSign.ISign.IPose {
        ++reads;
        return { lead: { fingers: { Index: [70, 70, 40] }, at: { ...place, out: 0.4 } } };
      },
      times: { arrives: 0.3, passes: 0, cycle: 0.4, lasts: 0.2, back: 0.3 },
    };
    const withoutFar: AutoMovieMotionSign.ISign = {
      near: { lead: { at: place } },
      times: { arrives: 0.3, passes: 0, cycle: 0.4, lasts: 0.2, back: 0.3 },
    };
    const actWithFar = AutoMovieMotionSign.give({ ...START, id: "once", sign: withFar, times: timesOf(withFar) });
    assert.equal(reads, 0, "the unused pose is never read");
    const actWithoutFar = AutoMovieMotionSign.give({ ...START, id: "once", sign: withoutFar, times: onceOf(withoutFar) });
    assert.deepEqual(actWithFar, actWithoutFar);
    assert.equal(idsOf(findStatement(actWithFar, "way", "group")).includes("leadShape"), false);
    // Positive controls: ends="far" and passes=1 do visit stroke1 and shape the hand there.
    const endsFar = AutoMovieMotionSign.give({ ...START, id: "farEnd", sign: withFar, times: timesOf(withFar, { ends: "far" }) });
    assert.equal(reads, 1);
    assert.equal(idsOf(findStatement(endsFar, "way", "group")).includes("leadShape"), false);
    assert.ok(idsOf(findStatement(endsFar, "way/strokes/way", "group")).includes("shape1"));
    const onePass = AutoMovieMotionSign.give({ ...START, id: "onePass", sign: withFar, times: timesOf(withFar, { passes: 1 }) });
    assert.equal(reads, 2);
    assert.deepEqual(findStatement(onePass, "way/leadShape/arrival", "instant").bounds?.at(-1)?.after, at("@Sign/strokes/stroke1"));
  });

  test("a phrase keeps both eyes on its target while only its first sign smiles", (): void => {
    const toward = worldAt({ x: 0.5, y: 1.6, z: 2 });
    const phrase = AutoMovieMotionSign.phrase({
      ...START, id: "speaks", toward,
      signs: [
        { sign: "raiseHand", times: onceOf("raiseHand"), face: { mouthSmileLeft: 0.75 } },
        { sign: "tilt", times: onceOf("tilt"), face: null },
      ],
    });
    for (const sign of [0, 1]) for (const eye of ["leftEye", "rightEye"]) {
      const { aim } = findStatement(phrase, `way/eyes${sign}/way/${eye}/way/points`, "goal");
      assert.ok(aim.type === "measure" && aim.measure.type === "angle" && aim.measure.b.type === "aimed");
      assert.deepEqual(aim.measure.b.toward, { ...toward, shared: "@Sign/toward" });
    }
    const { keys } = findStatement(phrase, "way/shows/way/plays", "keys");
    assert.deepEqual(keys.map(({ values }) => values.find(({ of }) => of === "mouthSmileLeft")?.value), [0, 0.75, 0.75, 0, 0, 0]);
  });

  test("point and a single size return to the stated palms unless asked to stay", (): void => {
    expectTypeOf<AutoMovieMotionSign.ISize>().not.toHaveProperty("palmUp");
    const stood = { ...STAGE_START, offset: 0.15 };
    const start = { ...START, id: "shows", stood, arrives: 0.4, lasts: 0.25, back: 0.3 };
    const point = AutoMovieMotionSign.point({
      ...start, with: "index", toward: worldAt({ x: 0, y: 1.4, z: 2 }), within: { aim: 4 },
    });
    const single = (back: number | null) => AutoMovieMotionSign.size({
      ...start, metres: 0.32, fingers: "flat", place: { up: 0.1, ahead: 0.45 }, back,
    });
    const size = single(0.3);
    for (const [act, sides] of [[point, ["right"]], [size, ["left", "right"]]] as const)
      for (const [index, side] of sides.entries()) {
        const home = placed(act, `way/returns${index}/way/arrives`);
        assert.ok(home.in?.type === "held" && home.in.at.type === "instant");
        assert.deepEqual(home.in.frame, onPart("a", `${side}Palm`));
        assert.equal(home.in.at.offset, stood.offset);
      }
    const stays = single(null);
    assert.equal(idsOf(stays).includes("stroke1"), false);
    assert.equal(idsOf(findStatement(stays, "way", "group")).some((id) => id.startsWith("returns")), false);
    assert.equal(secondsOf(stays)("end"), secondsOf(stays)("left0"));
    assert.equal(secondsOf(size)("end"), secondsOf(size)("left0") + 0.3);
  });

  test("a size is half of its metres to each side of the chest, and passes to the next one without a rest", (): void => {
    const size = AutoMovieMotionSign.size({
      ...START, id: "measures", metres: 0.25, to: { metres: 0.45, arrives: 0.5 }, fingers: "flat", place: { up: 0.1, ahead: 0.45 }, arrives: 0.5, lasts: 0.4, back: 0.4,
    });
    for (const [stroke, metres] of [0.25, 0.45].entries()) for (const [index, side, sign] of [[0, "left", 1], [1, "right", -1]] as const) {
      const { frame, in: target } = placed(size, `way/places${stroke}x${index}/way/arrives`);
      assert.deepEqual(frame, onPart("a", `${side}Palm`));
      assert.ok(target?.type === "offset" && typeof target.shift?.x === "object" && target.shift.x.type === "sum");
      // The left of a person is +X.
      const out = metresOf(target.shift.x);
      assert.ok(Math.abs(out - sign * metres / 2) <= 1e-12, `${side} palm at ${out}`);
    }
    // The act is the gesture itself, whose names its own statements read.
    assert.equal(size.label, "Gesture");
    assert.deepEqual(findStatement(size, "left0", "instant").bounds, [{ after: at("@Gesture/stroke0"), least: 0, most: 0 }]);
    assert.deepEqual(["stroke1", "left1"].map((id) => findStatement(size, id, "instant").bounds?.[0]?.prefers), [0.5, 0.4]);
  });
});
