import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, expectTypeOf, test } from "vitest";

import { aidWay } from "../../../executable/cases/staged/aidWay";
import { stepped } from "../../../executable/cases/staged/danceStepCases";
import { partnerCase } from "../../../executable/cases/staged/partnerCase";
import { touchCase } from "../../../executable/cases/staged/touchCase";
import { voiceOf } from "../../../executable/cases/staged/voiceOf";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { compileActs } from "../../../internal/test/staging/compileActs";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { AutoMovieMotionHandling } from "../../interaction/handling/AutoMovieMotionHandling";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { AutoMovieMotionDance } from "./AutoMovieMotionDance";

const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

test.each([8, 16])("departures never precede the previous landing across %i dance steps", (count) => {
  const floor = placeBox({ id: "floor", half: { x: 1, y: 0.05, z: 1 }, mass: null, at: { x: 0, y: 0, z: 0 } });
  for (const air of [0.25, 0.5, 0.75, 0.25]) {
    let reads = 0, sides = 0, times = 0, feet = 0, balls = 0;
    const step = (i: number): AutoMovieMotionDance.IStep => ({
      name: `land${i}`,
      get side() { ++sides; return i % 2 ? "left" as const : "right" as const; },
      get foot() { ++feet; return {}; },
      get at() { ++times; return i * 0.5; },
      get ball() { ++balls; return false; },
      get air() { ++reads; return i === count ? air : 0.25; },
    });
    const dance = AutoMovieMotionDance.steps({
      id: "dances", from: STAGE_START, body: "a", by: "leg", lift: 0.03, air: 0.2, closes: null,
      steps: [step(1), ...Array.from({ length: count - 1 }, (_, i) => step(i + 2))],
    });
    assert.equal(reads, count);
    assert.deepEqual([sides, times, feet, balls], [count, count, count, count]);
    const clock = { ...dance, statements: dance.statements.filter((one) => one.type === "instant") };
    const { played, errors, warnings } = drawActs({ seconds: count, bodies: [floor], statements: [clock] });
    const off = played.second(`dances/off land${count}`);
    const last = played.second(`dances/land${count - 1}`);
    assert.ok(off >= last, JSON.stringify({ last, off }));
    assert.deepEqual(errors, []);
    assert.equal(last, (count - 1) * 0.5);
    if (air <= 0.5) {
      assert.equal(off, count * 0.5 - air);
      assert.deepEqual(warnings, []);
    } else {
      // Durations are wishes. The hard order holds and the exact unmet air time is reported.
      assert.equal(off, last);
      assert.deepEqual(warnings.map(({ kind, value }) => [kind, value]), [["missed", 0.25]]);
      assert.ok(warnings[0]!.reason.includes(`dances/off land${count}`));
      const beat = played.report.statements.find(({ statement }) => statement.path.join("/") === `dances/off land${count}`);
      assert.deepEqual(beat?.answers.map(({ part, outcome }) => [part, outcome.type, "remains" in outcome ? outcome.remains : undefined]), [
        [null, "met", { value: 0, unit: "s" }],
        ["prefers", "nearest", { value: 0.25, unit: "s" }],
      ]);
    }
  }
});

/** Finds a nested statement by id along a chain of groups. */
function findStatement(group: IAutoMovieStagingGroup, ...path: readonly string[]): IAutoMovieStagingStatement {
  let current: IAutoMovieStagingStatement = group;
  for (const id of path) {
    assert.ok(current.type === "group", `expected group before ${id}`);
    const next: IAutoMovieStagingStatement | undefined = current.statements.find((statement) => statement.id === id);
    assert.ok(next !== undefined, `missing statement ${id}`);
    current = next;
  }
  return current;
}

test("a step hands its authored times on and leaves their sum to the reader of the staging", (): void => {
  const { statements } = AutoMovieMotionDance.steps({
    id: "dances", from: STAGE_START, body: "a", by: "leg", lift: 0.03, air: 0.2, closes: 0.4,
    steps: [{ name: "one", at: 1, side: "left", foot: { x: 0.2 } }, { name: "two", at: 2, side: "right", foot: { x: 0.2 }, air: 0.4 }],
  });
  const wanted = (id: string): unknown => {
    const moment = statements.find((statement) => statement.id === id);
    assert.ok(moment?.type === "instant" && moment.bounds !== undefined);
    return moment.bounds[0]!.prefers;
  };
  assert.deepEqual(wanted("off one"), { type: "sum", terms: [{ value: 1 }, { value: 0.2, factor: -1 }, { value: 0, factor: -1 }] });
  assert.deepEqual(wanted("off two"), { type: "sum", terms: [{ value: 2 }, { value: 0.4, factor: -1 }, { value: 1, factor: -1 }] });
  assert.deepEqual(wanted("two"), { type: "sum", terms: [{ value: 0.4, factor: 0.5 }] });
});

test("a foot bears from its footfall to its next step, a ball step on its toes until the dance closes", (): void => {
  const dance = (closes: number | null) => readSupports(AutoMovieMotionDance.steps({
    id: "dances", from: STAGE_START, body: "a", by: "scene", lift: 0.06, air: 0.3, closes,
    steps: [
      { name: "one", at: 0.8, side: "left", foot: { x: 0.25, z: 0.1 }, ball: true },
      { name: "two", at: 1.5, side: "right", foot: { x: 0.25, z: 0.25 } },
    ],
  }), "a");
  const [right, ball] = [["rightHeel", "rightToePads"], ["leftToePads"]];
  const steps = [FEET, right, right, [...ball, ...right], ball, ball, [...ball, "rightSole"]];
  const open = dance(null);
  assert.deepEqual(open.beats, ["begin", "off one", "mid one", "one", "off two", "mid two", "two", "end"]);
  assert.deepEqual(open.beats.map(open.sites), [...steps, [...ball, "rightSole"]]);
  const closed = dance(0.4);
  assert.deepEqual(closed.beats, ["begin", "off one", "mid one", "one", "off two", "mid two", "two", "stood", "end"]);
  assert.deepEqual(closed.beats.map(closed.sites), [...steps, ["leftHeel", ...ball, "rightSole"], ["leftHeel", ...ball, "rightSole"]]);
});

test("sway hands its passes to a cycle and names every beat and rise", (): void => {
  type Vertical = Omit<AutoMovieMotionDance.ISway, "aside" | "trails" | "ends">;
  expectTypeOf<Vertical>().toExtend<AutoMovieMotionDance.ISway>();
  expectTypeOf<Vertical & { ends: "far" }>().not.toExtend<AutoMovieMotionDance.ISway>();
  expectTypeOf<Vertical & { trails: number }>().not.toExtend<AutoMovieMotionDance.ISway>();
  expectTypeOf<Vertical & { aside: number; ends: "far"; trails: number }>().toExtend<AutoMovieMotionDance.ISway>();
  const lateral = AutoMovieMotionDance.sway({ id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, passes: 3, ends: "far", closes: 0.4, aside: 0.05, sinks: 0.02 });
  const lateralCycle = findStatement(lateral, "way", "sways", "way", "pass");
  assert.ok(lateralCycle.type === "cycle");
  const bothBeats = { type: "sum", terms: [{ value: 0.5, factor: 2 }] };
  assert.deepEqual(lateralCycle.period, { least: bothBeats, most: bothBeats });
  assert.deepEqual(lateralCycle.until, { type: "passes", count: 3 });
  for (const name of ["still", "beat1", "up1", "beat8", "up8", "stood", "end"] as const) {
    assert.ok(lateral.statements.some((statement) => statement.type === "instant" && statement.id === name), `missing ${name}`);
  }

  const vertical = AutoMovieMotionDance.sway({ id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, passes: 7, closes: 0.4, sinks: 0.03 });
  const verticalCycle = findStatement(vertical, "way", "sways", "way", "pass");
  assert.ok(verticalCycle.type === "cycle");
  assert.deepEqual(verticalCycle.period, { least: 0.5, most: 0.5 });
  assert.deepEqual(verticalCycle.until, { type: "passes", count: 7 });

  const still = AutoMovieMotionDance.sway({ id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, passes: 7, closes: 0.4 });
  const stillWay = findStatement(still, "way");
  assert.ok(stillWay.type === "group");
  assert.deepEqual(stillWay.statements.map(({ id }) => id), ["stands"]);
});

test("who sways stands on both feet but for the parts that are free", (): void => {
  const standing = (free?: readonly string[]) => {
    const stands = findStatement(AutoMovieMotionDance.sway({
      id: "sways", from: STAGE_START, body: "a", opens: 0.8, seconds: 0.5, passes: 1, closes: 0.4, aside: 0.05, ...(free === undefined ? {} : { free }),
    }), "way", "stands");
    assert.ok(stands.type === "group");
    return readSupports(stands, "a").sites("contact");
  };
  assert.deepEqual(standing(), FEET);
  assert.deepEqual(standing(["leftToePads"]), FEET.filter((part) => part !== "leftToePads"));
});

test.each([0, 8, 16])("a sway with %i passes resolves leg frames only for distinct hip poses", (passes) => {
  let reads = 0;
  const body = { id: "a", names: { get leftSole() { ++reads; return "sole"; } } };
  const dance = AutoMovieMotionDance.sway({
    id: "sway", from: STAGE_START, body, opens: 0.5, seconds: 0.5, passes,
    closes: 0.25, aside: 0.05, trails: 0.2, sinks: 0.02,
  });
  const way = findStatement(dance, "way");
  assert.ok(way.type === "group");
  assert.equal(way.statements.some(({ id }) => id === "sways"), passes > 0);
  const root = findStatement(dance, "way", "enters", "way", "rootAt1");
  assert.ok(root.type === "goal" && root.aim.type === "frame" && root.aim.in.type === "offset");
  const x = root.aim.in.shift?.x;
  assert.ok(x && typeof x === "object" && x.type === "length");
  assert.deepEqual(x.to, onPart("a", "sole"));
  assert.equal(x.share, 0.05);
  // Three axes per pose and one shared spread. Only a repeated sway
  // needs the two poses on the opposite side.
  assert.equal(reads, passes === 0 ? 10 : 16);
});

test("sway reads opposite poses only for a crossing and skips the parts freed from support", () => {
  for (const kind of ["still", "vertical", "far"] as const) {
    const reads = { leg: 0, heel: 0, pads: 0 };
    const body = {
      id: "a",
      names: {
        get leftSole() { ++reads.leg; return "sole"; },
        get rightHeel() { ++reads.heel; return "rightHeel"; },
        get rightToePads() { ++reads.pads; return "rightToePads"; },
      },
    };
    const dance = AutoMovieMotionDance.sway({
      id: "sway", from: STAGE_START, body, opens: 0.5, seconds: 0.5, closes: 0.25,
      ...(kind === "far" ? { passes: 0, aside: 0.06, ends: "far" as const }
        : kind === "vertical" ? { passes: 8, sinks: 0.02 } : { passes: 0 }),
      free: kind === "still" ? FEET : ["rightToePads"],
    });
    const way = findStatement(dance, "way");
    assert.ok(way.type === "group");
    assert.deepEqual(reads, { leg: kind === "still" ? 0 : kind === "far" ? 16 : 10, heel: kind === "still" ? 0 : 1, pads: 0 });
    if (kind === "still") {
      assert.deepEqual(way.statements, []);
      continue;
    }
    const stands = findStatement(way, "stands");
    assert.ok(stands.type === "group");
    assert.deepEqual(readSupports(stands, "a").sites("contact"), ["leftHeel", "leftToePads", "rightHeel"]);
    if (kind === "far") {
      const root = findStatement(way, "closes", "way", "rootAt1");
      assert.ok(root.type === "goal" && root.aim.type === "frame" && root.aim.in.type === "offset");
      const x = root.aim.in.shift?.x;
      assert.ok(x && typeof x === "object" && x.type === "length");
      assert.deepEqual(x.share, { type: "sum", terms: [{ value: 0.06, factor: -1 }] });
    }
  }
});

test("the last rise keeps the stated trail until the return to standing", () => {
  for (const passes of [0, 2])
    for (const ends of [undefined, "far"] as const) {
      const dance = AutoMovieMotionDance.sway({
        id: "sway", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, passes,
        ...(ends ? { ends } : {}), closes: 0.4, aside: 0.05, trails: 0.2, sinks: 0.02,
      });
      const share = (index: number) => {
        const root = findStatement(dance, "way", "closes", "way", `rootAt${index}`);
        assert.ok(root.type === "goal" && root.aim.type === "frame" && root.aim.in.type === "offset");
        const x = root.aim.in.shift?.x;
        assert.ok(typeof x === "object" && x !== null && x.type === "length");
        return x.share;
      };
      const rise = ends === "far" ? 2 : 0;
      assert.deepEqual(share(rise), {
        type: "sum", terms: [{ value: 0.05, factor: ends === "far" ? [0.2, -1] : 0.2 }],
      });
      assert.equal(share(rise + 1), 0);
    }
});

test("a step transfers weight to the part bearing the next departure", () => {
  for (const ball of [false, true]) {
    const dance = AutoMovieMotionDance.steps({
      id: "dances", from: STAGE_START, body: "a", by: "scene", lift: 0.06, air: 0.3, closes: null,
      steps: [
        { name: "one", at: 0.8, side: "left", foot: { x: 0.25 }, ball },
        { name: "two", at: 1.5, side: "right", foot: { x: 0.25 } },
        { name: "three", at: 2.2, side: "left", foot: {} },
      ],
    });
    const support = (index: number) => {
      const goal = findStatement(dance, "way", `named0At${index}`);
      assert.ok(goal.type === "goal" && goal.aim.type === "frame" && goal.aim.frame.type === "mass");
      const site = goal.aim.in;
      assert.ok(site.type === "offset" && site.from.type === "body");
      return site.from.frame;
    };
    const held = ball ? "leftToePads" : "leftSole";
    assert.deepEqual([0, 2, 3, 5, 6].map(support), ["rightSole", held, held, "rightSole", "rightSole"]);
  }
});

describe("Preserve absolute case times and stop rescanning prior steps and partners", () => {
  for (const size of [8, 16]) {
    test(`read each of ${size} walking times once, including the changed final landing`, () => {
      const stops = Array.from({ length: size }, (_, i) => [i, { x: 0, y: 0, z: i }] as const);
      let reads = 0;
      let last = 0.5;
      const steps = stops.map(([i]) => ({
        side: "left" as const, waits: 0.25,
        get seconds() { ++reads; return i === size - 1 ? last : 0.5; },
      }));
      const show = () => aidWay.sets({ id: "sets", thing: "cane", walk: { steps, seconds: 1 }, stops, moves: 0.125, rest: 0.5 });
      assert.equal(reads, 0);
      for (last of [0.5, 0.75, 0.5]) {
        reads = 0;
        const group = show();
        const moments = group.statements.filter((s) => s.type === "instant").filter((s) => s.id.startsWith("leave"));
        assert.deepEqual(moments.map((m) => m.bounds?.[0]?.least), stops.map(([i]) => {
          const before = i === 0 ? 0.3 : 1.29 + (i - 1) * 0.75;
          const after = i === size - 1 ? before + 0.25 + last + 0.5 : 1.29 + i * 0.75;
          return after - before - 0.125;
        }));
        assert.equal(reads, size);
      }
    });

    test(`read ${size} dance steps once while the other foot stays`, () => {
      const steps = Array.from({ length: size }, (_, i) => ["left", i / 100, 0] as const);
      const counted = countRows(steps);
      const dance = stepped("repeated", steps);
      assert.equal(counted(), size);
      const group = dance.stage("f-average").statements.find((s) => s.id === "set");
      assert.ok(group?.type === "group");
      const way = findStatement(group, "way");
      assert.ok(way.type === "group");
      const spans = way.statements.filter((s) => s.type === "relation").map(({ b, during }) => {
        assert.ok(b.type === "offset" && b.from.type === "body" && b.from.body === "a");
        return [b.from.frame, during.from, during.to];
      });
      // Consecutive steps of one foot meet the floor for just the landing instant.
      // Check those exact contacts as well as the foot held through every swing.
      const atBeat = (name: string) => ({ type: "instant", id: `@${group.label}/${name}` });
      const begin = atBeat("begin");
      assert.deepEqual(spans, [
        ...["leftHeel", "leftToePads"].flatMap((part) => [
          [part, begin, atBeat("loads")],
          ...Array.from({ length: size }, (_, i) => {
            const beat = atBeat(`beat${i + 1}`);
            return [part, beat, i + 1 === size ? null : beat];
          }),
        ]),
        ["rightHeel", begin, null], ["rightToePads", begin, null],
      ]);
      const beats = group.statements.filter((s) => s.type === "instant").map(({ id }) => id);
      assert.deepEqual(beats, ["begin", "still", "loads", ...Array.from({ length: size }, (_, i) => [`passes${i + 1}`, `beat${i + 1}`]).flat(), "stood", "end"]);
      assert.equal(counted(), size);
    });

    test.each(["alone", "together"] as const)(`read ${size} ends once %s and return only the leading end`, (style) => {
      const hands: [touchCase.IEnd, ...touchCase.IEnd[]] = [["leftPalm", "nose"]];
      const pair: [partnerCase.IEnd, ...partnerCase.IEnd[]] = [{ end: "leftPalm", on: "nose", fingers: "flat" }];
      for (let i = 1; i < size; ++i) {
        const end = i === size - 1 ? "rightPalm" : "leftIndexPad";
        hands.push([end, "nose"]);
        pair.push({ end: i === 2 ? "chin" : end, on: "nose", fingers: "flat", who: i === 3 ? "b" : "a" });
      }
      const counted = countRows(style === "alone" ? hands : pair);
      const row = style === "alone"
        ? touchCase(style, { touches: [{ arrives: 1, lasts: 1, ends: hands, fingers: { left: FINGERS.flat, right: FINGERS.flat } }] })
        : partnerCase(style, { touches: [{ arrives: 1, lasts: 1, ends: pair }] });
      const group = row.stage("f-average").statements.find((s) => s.id === "touch0");
      assert.ok(group?.type === "group");
      const way = findStatement(group, "way");
      assert.ok(way.type === "group");
      const ids = way.statements.map(({ id }) => id);
      const leads = style === "alone" ? [0, size - 1] : [0, 2, 3, size - 1];
      assert.deepEqual(ids.filter((id) => id.startsWith("returns")), leads.map((i) => `returns${i}`));
      assert.deepEqual(ids.filter((id) => id.startsWith("shape")), leads.filter((i) => i !== 2).map((i) => `shape${i}`));
      assert.equal(counted(), size);
    });

    test(`read ${size} notes once and keep the stated starts exactly`, () => {
      const notes = Array.from({ length: size }, (_, i) => [onPart("key", "top"), i * 0.1, 0.03] as const);
      const counted = countRows(notes);
      const voice = voiceOf("notes", onPart("pad", "bottom"), notes);
      const play = AutoMovieMotionHandling.play({ id: "plays", from: STAGE_START, voices: [voice], supports: [], stance: UNSTATED });
      const when = secondsOf(play, "way/notes");
      assert.deepEqual([counted(), when(`contact${size - 1}`)], [size, (size - 1) * 0.1]);
      for (let i = 0; i < size; ++i) {
        assert.equal(when(`contact${i}`), i * 0.1);
        assert.deepEqual(voice.sites[i]!.when, { type: "instant", id: "@Contact/begin", offset: i * 0.1 });
      }
      assert.equal(counted(), size);
    });
  }

  test("overlapping notes on one pad conflict at the authored second", () => {
    const key = onPart("key", "top");
    const voice = voiceOf("notes", onPart("pad", "bottom"), [[key, 0.1, 0.2], [key, 0.2, 0.1]], { clear: 0 });
    const play = AutoMovieMotionHandling.play({ id: "plays", from: STAGE_START, voices: [voice], supports: [], stance: UNSTATED });
    const bodies = ["key", "pad"].map((id, i) => placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { x: 0, y: i * 0.2, z: 0 } }));
    const result = compileActs({ bodies, statements: [play], seconds: 1 });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ reason, path }) => /contact1/.test(reason + path)), JSON.stringify(result.errors));
  });
});

function countRows(rows: readonly unknown[]): () => number {
  let count = 0;
  rows.forEach((row, index) => {
    Object.defineProperty(rows, index, { get() { ++count; return row; } });
  });
  return () => count;
}
