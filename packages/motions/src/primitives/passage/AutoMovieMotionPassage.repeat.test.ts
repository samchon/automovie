import type { IAutoMovieStagingGroup, IAutoMovieStagingNumber } from "@automovie/interface";
import { AutoMovieKinematicsMomentTimes, AutoMovieKinematicsStagingReading } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { onPart } from "../../internal/statement/onPart";
import { sum } from "../../internal/statement/sum";
import { readStillRigs } from "../../internal/test/matrix/readStillRigs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../internal/test/staging/assertJoined";
import { assertNear } from "../../internal/test/staging/assertNear";
import { drawnAbout } from "../../internal/test/staging/drawnAbout";
import { findStatement } from "../../internal/test/staging/findStatement";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "../target/AutoMovieMotionReach";
import { AutoMovieMotionPassage } from "./AutoMovieMotionPassage";

/** Read names in the actual cycle scopes and solve the declared clock without solving a pose. */
function schedule(act: IAutoMovieStagingGroup) {
  const bodies = [
    placeReacher({ id: "arm", length: 0.4, at: ORIGIN }),
    placeBox({ id: "table", at: ORIGIN, half: { x: 0.5, y: 0.1, z: 0.5 }, mass: null }),
  ];
  const read = AutoMovieKinematicsStagingReading.read({
    rigs: readStillRigs(bodies.map((body) => ({ body }))),
    staging: {
      type: "staging", id: "cycle", gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, report: [],
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 }, bodies,
      statements: [{ type: "instant", id: STAGE_START.id, at: { type: "second", second: 0 } }, act],
      end: { type: "instant", id: `${act.id}/end` },
    },
  });
  if (!read.success) assert.fail(JSON.stringify(read.errors));
  const { moments, durations, statements } = read.value;
  const times = AutoMovieKinematicsMomentTimes.solve({ moments, durations, events: [], cuts: [], wanted: [], tolerance: 0.001 });
  if (!times.success) assert.fail(JSON.stringify(times.errors));
  const { seconds } = times.value;
  return (id: string) => statements.filter(({ statement }) => statement.id === id)
    .map(({ from, to }) => [seconds[from]!, seconds[to]!] as const);
}

const common = { id: "repeat", from: STAGE_START, period: { least: 1, most: 1 }, count: 2 };

test.each([0, 0.25])("contacts and support across a pass end at phase %s", (phase) => {
  const tip = onPart("arm", "tip");
  const edge = { over: 0, clear: 0 };
  for (const span of [
    { from: 0.8, to: 1.2 }, { from: 1.6, to: 2.4, of: 2 }, { from: 0.8, to: sum(1, 0.2) },
  ]) {
    const contact = { ...span, a: onPart("table", "top"), b: tip, begin: edge, end: edge, sets: null };
    const passage = schedule(AutoMovieMotionPassage.repeat({
      ...common,
      parts: [{
        id: "part", phase, overlap: 0, positions: [], contacts: [contact], joints: [],
        balanced: [{ ...span, bodies: ["arm"] }],
      }],
    }));
    const check = (times: ReturnType<ReturnType<typeof schedule>>) => {
      assert.equal(times.length, 2);
      for (const [pass, [from, to]] of times.entries()) {
        assertNear(from, phase + pass + 0.8, "touch", 1e-9);
        assertNear(to, phase + (pass ? 2 : 1.2), "release", 1e-9);
      }
    };
    check(passage("partTouch0"));
    assert.deepEqual(passage("partBalance0"), []);
    if (phase === 0) {
      const reach = schedule(AutoMovieMotionReach.repeat({
        ...common, touches: [contact],
        places: [{ end: tip, target: worldAt(ORIGIN), share: 0.5, sets: null }],
      }));
      check(reach("touch0"));
    }
  }
});

test("two pass numbers that spell the same alias are reported by the compiler instead of renamed", () => {
  const bodies = [placeReacher({ id: "arm", length: 0.4, at: ORIGIN })];
  const act = AutoMovieMotionPassage.repeat({
    ...common, count: 12, parts: [{
      id: "voice", phase: 0, overlap: 0.2, contacts: [], joints: [],
      positions: ["low", "low1"].map((name, i) => ({
        name, share: i ? 1 : 0.5, named: [], root: null,
        bends: [{ coordinate: { body: "arm", of: "lift" }, value: i ? 20 : 10 }],
      })),
    }],
  });
  const read = AutoMovieKinematicsStagingReading.read({
    rigs: readStillRigs(bodies.map((body) => ({ body }))),
    staging: {
      type: "staging", id: "cycle", gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, report: [],
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 }, bodies,
      statements: [{ type: "instant", id: STAGE_START.id, at: { type: "second", second: 0 } }, act],
      end: { type: "instant", id: `${act.id}/end` },
    },
  });
  assert.equal(read.success, false);
  assert.ok(read.errors.some(({ reason, path }) => reason.includes("low11") || path.includes("low11")), JSON.stringify(read.errors));
});

test("the numbered moments are names alone while a joint goes through its positions", () => {
  const lifts = (name: string, share: number, value: number) => ({
    name, share, root: null, named: [], bends: [{ coordinate: { body: "arm", of: "lift" }, value }],
  });
  const play = (own: Pick<AutoMovieMotionPassage.IRepeat, "numbered">) => playActs({
    seconds: 2.2, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.4, at: ORIGIN })],
    statements: [AutoMovieMotionPassage.repeat({
      ...common, ...own,
      parts: [{ id: "arm", phase: 0, overlap: 0, contacts: [], joints: [], positions: [lifts("up", 0.5, 65), lifts("down", 1, 40)] }],
    })],
  });
  const numbered = play({});
  const plain = play({ numbered: false });
  const names = ["up0", "down0", "up1", "down1"].map((name) => `repeat/way/${name}`);
  assert.deepEqual(names.map((name) => numbered.second(name)), [0.5, 1, 1.5, 2]);
  assert.ok(!plain.motion.instants.some(({ statement }) => names.includes(statement.path.join("/"))), "no name of its own");
  for (const second of [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.2]) {
    const lift = plain.value("arm", "lift", second);
    assertNear(lift, numbered.value("arm", "lift", second), `the same way at ${second}`, 1e-6);
    if (second % 1 === 0.5) assertNear(lift, 65, `up at ${second}`, 0.501);
    if (second % 1 === 0) assertNear(lift, 40, `down at ${second}`, 0.501);
  }
  assertJoined(numbered, "arm", ["tip"], names);
});

test("overlap belongs to one part and only to joins within its pass, and each part draws its own", () => {
  const part = (id: string, overlap: IAutoMovieStagingNumber) => ({
    id, phase: 0, contacts: [], joints: [], overlap,
    positions: [0.25, 0.5, 1].map((at, i) => ({
      name: id + i, share: at, root: null, named: [],
      bends: [{ coordinate: { body: id, of: "bend" }, value: -20 }],
    })),
  });
  for (const overlaps of [[sum(0.05, 0.1), 0], [drawnAbout(0.15), drawnAbout(0.3)]] as const) {
    const act = AutoMovieMotionPassage.repeat({ ...common, parts: [part("arm", overlaps[0]), part("other", overlaps[1])] });
    const { members } = findStatement(act, "way/pass", "cycle");
    for (const [index, member] of members.entries()) {
      const goals = member.statements.filter((s) => s.type === "goal");
      assert.equal(goals.length, 3);
      assert.equal(goals[0]!.approach?.overlap, undefined);
      // With `pass` the name belongs to the member, so both joins of a part read one draw and the other part another.
      const number = overlaps[index]!;
      for (const goal of goals.slice(1))
        assert.deepEqual(goal.approach?.overlap, number === 0 ? 0 : { type: "shared", id: "@Passage/overlap", number, pass: true });
    }
  }
});

test.each([1, 32, 64])("every wish of a position sets out where the one before is left, and %i written axes are never compared", (count) => {
  let reads = 0;
  const bends = Array.from({ length: count }, (_, i) => ({
    coordinate: { body: "arm", get of() { ++reads; return `hinge${i}`; } }, value: 1,
  }));
  const root = (id: string) => ({
    frame: onPart(id), in: worldAt(ORIGIN), place: { x: 0 }, spread: { distance: 0.001, angle: 0.5 },
  });
  const act = AutoMovieMotionPassage.repeat({
    ...common, parts: [{
      id: "voice", phase: 0, overlap: 0.2, contacts: [], joints: [],
      positions: [
        { name: "first", share: 0.5, root: root("arm"), named: [], bends },
        { name: "second", share: 1, root: root("other"), named: [], bends: [...bends].reverse() },
      ],
    }],
  });
  const { statements } = findStatement(act, "way/pass", "cycle").members[0]!;
  // The shared axes and the root of another frame alike: the overlap concerns the joints that both lead.
  for (const [name, approach] of [
    ["first", { from: { type: "instant", id: "@Passage/voiceLeft1", later: -1 } }],
    ["second", { from: { type: "instant", id: "@Passage/voiceLeft0" }, overlap: 0.2 }],
  ] as const) {
    const goals = statements.flatMap((one) => one.type === "goal" && one.id.endsWith(name) ? [one] : []);
    assert.equal(goals.length, count + 1);
    for (const goal of goals) assert.deepEqual(goal.approach, approach, goal.id);
  }
  assert.equal(reads, 0, "references read");
});

test.each([8, 16])("an unnumbered cycle reads each position once and emits no aliases for %i passes", (count) => {
  const build = (numbered: boolean) => {
    const reads = [0, 0];
    const positions = ["out", "back"].map((name, i) => ({
      get name() { reads[i] = reads[i]! + 1; return name; },
      share: i === 0 ? 0.5 : 1, named: [], root: null,
      bends: [{ coordinate: { body: "arm", of: "lift" }, value: i === 0 ? 65 : 40 }],
    }));
    const act = AutoMovieMotionPassage.repeat({
      ...common, count, numbered,
      parts: [{ id: "arm", phase: 0, overlap: 0, contacts: [], joints: [], positions }],
    });
    const way = findStatement(act, "way", "group");
    return { cycle: findStatement(act, "way/pass", "cycle"), aliases: way.statements.filter((s) => s.type === "instant"), reads };
  };
  const plain = build(false);
  const named = build(true);
  assert.deepEqual(plain.reads, [1, 1]);
  assert.deepEqual(plain.aliases, []);
  assert.deepEqual(plain.cycle, named.cycle);
  assert.deepEqual(plain.cycle.until, { type: "passes", count });
  assert.equal(named.aliases.length, 2 * count);
  for (const name of ["out", "back"]) for (let pass = 0; pass < count; pass++) {
    const alias = named.aliases.find(({ id }) => id === name + pass);
    assert.deepEqual(alias?.bounds, [{ after: { type: "instant", id: `@Passage/${name}`, pass }, least: 0, most: 0 }]);
  }
});

test("only the part with overlap carries speed through the first mark and stops between passes", () => {
  const bodies = ["near", "far"].map((id, i) => placeReacher({ id, length: 0.4, at: { ...ORIGIN, x: 2 * i } }));
  // Both sides of the pass boundary open the bend, so a reversal cannot hide a missed stop.
  const part = (id: string, overlap: number): AutoMovieMotionPassage.IRepeat.IPart => ({
    id, phase: 0, overlap, contacts: [], joints: [],
    positions: [-70, -60, -50, -90, -80].map((value, j) => ({
      name: id + j, share: [0.125, 0.25, 0.5, 0.75, 1][j]!, ...(j === 1 ? { until: 0.375 } : {}), root: null, named: [],
      bends: [{ coordinate: { body: id, of: "bend" }, value }],
    })),
  });
  const play = (overlap: number) => playActs({
    seconds: 4.2, gravity: 0, bodies,
    statements: [AutoMovieMotionPassage.repeat({
      ...common, period: { least: 2, most: 2 },
      parts: [part("near", overlap), part("far", 0.2)],
    })],
  });
  const movingAtRest: { name: string; side: string; second: number; rate: number; overlap: number }[] = [];
  const observe = (overlap: number) => {
    const played = play(overlap);
    return bodies.map(({ id }, i) => {
      const index = played.motion.bodies.findIndex((body) => body.id === id);
      const bend = played.motion.bodies[index]!.rig.coordinates.findIndex(({ of }) => of === "bend");
      const result: number[] = [];
      for (const pass of [0, 1]) for (const [j, share, angle] of [[0, 0.125, -70], [1, 0.25, -60], [2, 0.5, -50], [3, 0.75, -90], [4, 1, -80]] as const) {
        const name = `repeat/way/${id}${j}${pass}`;
        const second = played.second(name);
        assertNear(second, 2 * (pass + share), name, 1e-9);
        assertJoined(played, id, ["tip"], [name]);
        for (const side of ["left", "right"] as const) {
          const sample = played.reader.read({ second, side, rates: true }).bodies[index];
          assert.ok(sample?.type === "present" && sample.rates);
          assertNear(sample.values[bend]!, angle, name, 0.5);
          const rate = sample.rates[bend]!;
          if (j === 0 && (i === 1 || overlap > 0)) assert.ok(rate > 1e-8, name);
          else if (!Number.isFinite(rate) || Math.abs(rate) > 1e-8) movingAtRest.push({ name, side, second, rate, overlap });
          if (j === 1) {
            const release = played.reader.read({ second: second + 0.25, side, rates: true }).bodies[index];
            assert.ok(release?.type === "present" && release.rates);
            assertNear(release.values[bend]!, angle, "held to release", 0.5);
            assertNear(release.rates[bend]!, 0, "at release", 1e-8);
          }
          result.push(rate);
        }
      }
      return result;
    });
  };
  const stopped = observe(0);
  const moving = observe(0.2);
  assert.deepEqual(moving[1], stopped[1], "the other part keeps its rates");
  assert.deepEqual(movingAtRest, [], "the hold, reversals and pass boundaries must be at rest");
});

test("a root wish moves a fixed post out and back in each pass", () => {
  const mark = (name: string, share: number, x: number) => ({
    name, share, named: [], bends: [],
    root: { frame: onPart("arm"), in: worldAt(ORIGIN), place: { x }, spread: { distance: 0.001, angle: 0.5 } },
  });
  const played = playActs({
    seconds: 2.2, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.4, at: ORIGIN })],
    statements: [AutoMovieMotionPassage.repeat({
      ...common, parts: [{
        id: "post", phase: 0, overlap: 0, contacts: [], joints: [],
        positions: [mark("out", 0.5, 0.05), mark("back", 1, 0)],
      }],
    })],
  });
  for (const pass of [0, 1]) for (const [name, share, x] of [["out", 0.5, 0.05], ["back", 1, 0]] as const) {
    const path = `repeat/way/${name}${pass}`;
    const second = played.second(path);
    assertNear(second, pass + share, path, 1e-9);
    assertJoined(played, "arm", [null, "tip"], [path]);
    for (const side of ["left", "right"] as const)
      assertNear(played.frame("arm", null, second, side).position.x, x, path, 0.001);
    const row = played.report.statements.find(({ statement }) =>
      statement.path.join("/") === "repeat/way/pass/root" + name && statement.passes[0] === pass);
    assert.ok(row && row.answers.length > 0, path);
    for (const { outcome } of row.answers) assert.equal(outcome.type, "met", path);
  }
});
