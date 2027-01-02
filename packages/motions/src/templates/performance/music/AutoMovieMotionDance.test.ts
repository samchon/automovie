import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { expectTypeOf, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { compileActs } from "../../../internal/test/staging/compileActs";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { playActs } from "../../../internal/test/staging/playActs";
import { readActs } from "../../../internal/test/staging/readActs";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { AutoMovieMotionDance } from "./AutoMovieMotionDance";

const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

test.each([8, 16])("departures never precede the previous landing across %i dance steps", (count) => {
  const floor = placeBox({ id: "floor", half: { x: 1, y: 0.05, z: 1 }, mass: null, at: { x: 0, y: 0, z: 0 } });
  for (const air of [0.25, 0.5, 0.75, 0.25]) {
    let reads = 0, sides = 0, times = 0, feet = 0, balls = 0;
    const step = (i: number): AutoMovieMotionDance.IStep => ({
      name: `land${i}`, until: i + 2 <= count ? `off land${i + 2}` : null,
      get side() { ++sides; return i % 2 ? "left" as const : "right" as const; },
      get foot() { ++feet; return {}; },
      get at() { ++times; return i * 0.5; },
      get ball() { ++balls; return false; },
      get air() { ++reads; return i === count ? air : 0.25; },
      bears: "Sole", facing: 0,
    });
    const dance = AutoMovieMotionDance.steps({
      id: "dances", from: STAGE_START, body: "a", by: "leg", lift: 0.03, closes: null,
      opening: { left: "off land1", right: "off land2" },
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
    id: "dances", from: STAGE_START, body: "a", by: "leg", lift: 0.03, closes: 0.4, endFacing: 0,
    opening: { left: "off one", right: "off two" },
    steps: [{ name: "one", at: 1, side: "left", until: null, foot: { x: 0.2 }, air: 0.2, bears: "Sole", facing: 0 }, { name: "two", at: 2, side: "right", until: null, foot: { x: 0.2 }, air: 0.4, bears: "Sole", facing: 0 }],
  });
  const bounds = (id: string) => {
    const moment = statements.find((statement) => statement.id === id);
    assert.ok(moment?.type === "instant" && moment.bounds !== undefined);
    return moment.bounds;
  };
  // A foot leaves its air before its own footfall, and no departure sums the times of earlier steps.
  for (const [name, previous, air] of [["one", "begin", 0.2], ["two", "one", 0.4]] as const)
    assert.deepEqual(bounds(`off ${name}`), [
      { after: at(`@Passage/${previous}`), least: 0 },
      { after: at(`@Passage/${name}`, { type: "sum", terms: [{ value: air, factor: -1 }] }), least: 0, most: 0 },
    ]);
  assert.deepEqual(bounds("two"), [{ after: at("@Passage/mid two"), least: 0 }, { after: at("@Passage/begin"), least: 0, prefers: 2 }]);
});

// Three beats a footfall. A prefix walked again for each departure has 3i - 2 beats at footfall i.
test.each([[4, 44], [6, 102]])("%i footfalls a dancer chain each beat to the one before, and the engine asks each beat once a role, not %i again", (count, repeated) => {
  const floor = placeBox({ id: "floor", half: { x: 1, y: 0.05, z: 1 }, mass: null, at: { x: 0, y: 0, z: 0 } });
  /** Read the clock with the engine and count how often it asks each given beat for its bounds. */
  const asked = (clock: IAutoMovieStagingGroup, beats: readonly IAutoMovieStagingStatement[]): number[] => {
    const counts = beats.map(() => 0);
    for (const [index, beat] of beats.entries()) {
      assert.ok(beat.type === "instant");
      const { bounds } = beat;
      Object.defineProperty(beat, "bounds", { configurable: true, enumerable: true, get() { ++counts[index]!; return bounds; } });
    }
    readActs([floor], [clock]);
    return counts;
  };
  const perBeat = new Set<number>();
  let running = 0, again = 0;
  for (const [body, other] of [["a", 0], ["b", 1]] as const) {
    let times = 0;
    const step = (i: number): AutoMovieMotionDance.IStep => ({
      name: `land${i}`, until: i + 2 <= count ? `off land${i + 2}` : null, side: (i + other) % 2 ? "left" : "right", foot: {},
      get at() { ++times; return i * 0.5; },
      air: 0.25, bears: "Sole", facing: 0,
    });
    const dance = AutoMovieMotionDance.steps({
      id: "dances", from: STAGE_START, body, by: "leg", lift: 0.03, closes: null,
      opening: other === 0 ? { left: "off land1", right: "off land2" } : { left: "off land2", right: "off land1" },
      steps: [step(1), ...Array.from({ length: count - 1 }, (_, i) => step(i + 2))],
    });
    assert.equal(times, count);
    const moments = dance.statements.filter((one) => one.type === "instant").filter(({ id }) => id !== "begin" && id !== "end");
    const names = Array.from({ length: count }, (_, i) => [`off land${i + 1}`, `mid land${i + 1}`, `land${i + 1}`]).flat();
    assert.deepEqual(moments.map(({ id }) => id), names);
    for (const [index, { bounds }] of moments.entries())
      assert.deepEqual(bounds?.[0], { after: at(`@Passage/${index === 0 ? "begin" : names[index - 1]!}`), least: 0 });
    const clock = { ...dance, statements: dance.statements.filter((one) => one.type === "instant") };
    // The reading takes its own copies of the beats, so that the getters leave the played clock alone.
    const copy = (one: (typeof moments)[number]) => ({ ...one });
    const shared = moments.map(copy);
    const once = asked({ ...clock, statements: [...clock.statements.filter(({ id }) => !names.includes(id)), ...shared] }, shared);
    running += once.filter((n) => n > 0).length;
    for (const n of once) perBeat.add(n);
    // Control: each departure carries its own prefix of the chain, which the engine then asks for again.
    const prefixes = names.flatMap((_, start) => start % 3 !== 0 ? [] : moments.slice(0, start + 1).map((beat, index) => ({
      ...beat,
      id: `${beat.id} again ${start}`,
      bounds: beat.bounds!.map((bound, order) => order === 0 && index > 0 ? { ...bound, after: at(`@Passage/${names[index - 1]!} again ${start}`) } : bound),
    })));
    const repeatedly = asked({ ...clock, statements: [...clock.statements, ...prefixes] }, prefixes);
    again += repeatedly.filter((n) => n > 0).length;
    for (const n of repeatedly) perBeat.add(n);

    const { played, errors, warnings } = drawActs({ seconds: count, bodies: [floor], statements: [clock] });
    for (let i = 1; i <= count; ++i)
      for (const [name, lead] of [[`off land${i}`, 0.25], [`mid land${i}`, 0.125], [`land${i}`, 0]] as const)
        assertNear(played.second(`dances/${name}`), i * 0.5 - lead, name);
    assert.deepEqual([errors, warnings], [[], []]);
  }
  // However far down the chain a beat stands, the engine asks for it as often as for any other one.
  assert.equal(perBeat.size, 1, `asked ${[...perBeat].join(" and ")} times`);
  assert.deepEqual([running, again], [6 * count, repeated]);
});

test("the hips go where a step says, or face as it says over the foot that lands, and face at last as the close says", (): void => {
  expectTypeOf<Pick<AutoMovieMotionDance.IStep, "name" | "at" | "side" | "foot" | "air" | "bears" | "until">>().not.toExtend<AutoMovieMotionDance.IStep>();
  const facing = { type: "sum", terms: [{ value: 10, factor: 0.5 }, { value: 30, factor: 0.5 }] } as const;
  for (const endFacing of [20, facing] as const) {
    const dance = AutoMovieMotionDance.steps({
      id: "dances", from: STAGE_START, body: "a", by: "scene", lift: 0.06, closes: 0.4, endFacing,
      opening: { left: "off one", right: "off two" },
      steps: [
        { name: "one", at: 0.8, side: "left", until: null, foot: { x: 0.25 }, air: 0.3, bears: "Sole", facing: 35 },
        { name: "two", at: 1.5, side: "right", until: null, foot: { x: 0.25 }, air: 0.3, bears: "Sole", hips: { x: 0.12, turn: -15 } },
      ],
    });
    const way = findStatement(dance, "way");
    assert.ok(way.type === "group");
    // The hips have no place of their own where only their facing is stated. The mass over the bearing feet leads them there.
    const goals = [2, 5, 6].map((index) => {
      const root = findStatement(way, `rootAt${index}`);
      assert.ok(root.type === "goal" && root.aim.type === "frame");
      const { x, turnY } = root.aim.hold ?? {};
      return [x, turnY, way.statements.some(({ id }) => id === `named0At${index}`)];
    });
    const held = (value: number | typeof facing) => ({ type: "held", value });
    const open = { type: "open" };
    assert.deepEqual(goals, [[open, held(35), true], [held(0), held(-15), false], [open, held(endFacing), true]]);
  }
});

test("a drawn quantity of a dance has one name wherever its way, its supports and its beats use it", (): void => {
  // A step onto the ball bears on the pads and later on the heel, and its swing goes to the same place.
  assert.deepEqual(sharedDraws(AutoMovieMotionDance.steps({
    id: "dances", from: STAGE_START, body: "a", by: "leg", lift: drawnAbout(0.03), closes: 0.4, endFacing: 0,
    opening: { left: "off one", right: "off two" },
    steps: [
      { name: "one", at: 0.8, side: "left", until: null, foot: { x: drawnAbout(0.25), z: drawnAbout(0.1), turn: drawnAbout(12) }, air: 0.3, bears: "Sole", facing: 0, ball: true },
      { name: "two", at: 1.5, side: "right", until: null, foot: { x: 0.2 }, air: 0.3, bears: "ToePads", facing: 0 },
    ],
  })), new Map([[0.03, "@Passage/lift"], [0.25, "@Passage/step0.x"], [0.1, "@Passage/step0.z"], [12, "@Passage/step0.turn"]]));
  assert.deepEqual(sharedDraws(AutoMovieMotionDance.sway({
    id: "sways", from: STAGE_START, body: "a", opens: 0.6, seconds: drawnAbout(0.5), overlap: 0.2, passes: 2, ends: "far", closes: 0.4,
    aside: drawnAbout(0.05), trails: drawnAbout(0.3), sinks: drawnAbout(0.02),
  })), new Map([[0.5, "@Dance/seconds"], [0.05, "@Dance/aside"], [0.3, "@Dance/trails"], [0.02, "@Dance/sinks"]]));
});

test("the places of a step are counted from the stated stand, in legs of the dancer or in metres of the scene", (): void => {
  const stood = at("earlier/end");
  for (const by of ["leg", "scene"] as const) {
    const way = findStatement(AutoMovieMotionDance.steps({
      id: "dances", from: at("later/end"), stood, body: "a", by, lift: 0.06, closes: null,
      opening: { left: "off one", right: null },
      steps: [{ name: "one", at: 0.8, side: "left", until: null, foot: { x: 0.2 }, air: 0.3, bears: "Sole", hips: { x: 0.1 } }],
    }), "way");
    const root = findStatement(way as IAutoMovieStagingGroup, "rootAt2");
    assert.ok(root.type === "goal" && root.aim.type === "frame" && root.aim.in.type === "offset" && root.aim.in.from.type === "held");
    assert.deepEqual(root.aim.in.from.at, stood);
    assert.deepEqual(root.aim.in.shift?.x, by === "leg" ? { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: 0.1 } : 0.1);
    assert.ok(way.type === "group");
    const landed = way.statements.filter((one) => one.type === "relation").map(({ a }) => JSON.stringify(a)).filter((a) => a.includes("0.2"));
    assert.equal(landed.length, 1);
    assert.ok(landed[0]!.includes("earlier/end") && !landed[0]!.includes("later/end"));
    assert.equal(landed[0]!.includes('"share":0.2'), by === "leg");
  }
});

test("a foot bears from its footfall to its next step, a ball step on its toes until the dance closes", (): void => {
  const dance = (closes: number | null) => readSupports(AutoMovieMotionDance.steps({
    id: "dances", from: STAGE_START, body: "a", by: "scene", lift: 0.06, ...(closes === null ? { closes } : { closes, endFacing: 0 }),
    opening: { left: "off one", right: "off two" },
    steps: [
      { name: "one", at: 0.8, side: "left", until: null, foot: { x: 0.25, z: 0.1 }, air: 0.3, bears: "Sole", facing: 0, ball: true },
      { name: "two", at: 1.5, side: "right", until: null, foot: { x: 0.25, z: 0.25 }, air: 0.3, bears: "ToePads", facing: 0 },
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

test("a toe releases at the authored beat even before that foot takes another step", (): void => {
  const passage = (until: string | null) => AutoMovieMotionDance.steps({
    id: "steps", from: STAGE_START, body: "a", by: "scene", lift: 0.04, closes: null,
    opening: { left: "off tap", right: "off back" },
    steps: [
      { name: "tap", side: "left", at: 1, air: 0.4, until, foot: { z: 0.1 }, ball: true, bears: "Sole", facing: 0 },
      { name: "back", side: "right", at: 2, air: 0.4, until: null, foot: {}, bears: "ToePads", facing: 0 },
      { name: "home", side: "left", at: 3, air: 0.4, until: null, foot: {}, bears: "Sole", facing: 0 },
    ],
  });
  const early = readSupports(passage("back"), "a");
  const late = readSupports(passage("off home"), "a");
  assert.deepEqual(early.beats, late.beats);
  assert.deepEqual(early.sites("mid back"), ["leftToePads"]);
  assert.deepEqual(early.sites("back"), ["rightSole"]);
  assert.deepEqual(late.sites("back"), ["leftToePads", "rightSole"]);
  for (const beat of ["off home", "mid home", "home", "end"])
    assert.deepEqual(early.sites(beat), late.sites(beat));
  assert.deepEqual(readSupports(passage(null), "a").sites("mid home"), ["leftToePads", "rightSole"]);
  for (const until of ["back", "off home"]) {
    const played = playActs({ seconds: 3.4, bodies: [placeStrider("a")], statements: [passage(until)] });
    const beats = ["off tap", "mid tap", "tap", "off back", "mid back", "back", "off home", "mid home", "home"];
    assertActJoins(played, "a", [null, "leftToePads", "leftSole", "rightSole"], beats.map((name) => "steps/" + name));
    const feetAt = (name: string, side: "left" | "right") => {
      const second = played.second("steps/" + name);
      return Array.from(played.reader.read({ second, side }).relations, (index) => {
        const { b } = played.motion.relations[index]!;
        assert.equal(b.type, "fixed");
        const body = played.motion.bodies[b.body]!;
        assert.equal(body.id, "a");
        return body.rig.rig.sites?.[b.site]?.id;
      }).sort();
    };
    const transfer = until === "back" ? ["rightSole"] : ["leftToePads", "rightSole"];
    assertNear(played.second("steps/back"), 2, "right landing");
    assertNear(played.second("steps/off home"), 2.6, "left departure");
    assert.deepEqual(feetAt("back", "left"), ["leftToePads"]);
    assert.deepEqual(feetAt("back", "right"), transfer);
    assert.deepEqual(feetAt("off home", "left"), transfer);
    assert.deepEqual(feetAt("off home", "right"), ["rightSole"]);
    assert.deepEqual(feetAt("home", "left"), ["rightSole"]);
    assert.deepEqual(feetAt("home", "right"), ["leftSole", "rightSole"]);
  }
  const result = compileActs({ bodies: [placeAthlete("a", "f-average", "feet")], statements: [passage("missingRelease")] });
  assert.ok(!result.success);
  assert.ok(result.errors.some(({ reason, path }) => (reason + path).includes("missingRelease")), JSON.stringify(result.errors));
});

test.each([0, 8, 16])("sway uses one clock with and without public names over %i passes", (passes) => {
  for (const form of [{}, { sinks: 0.03 }, { aside: 0.05, trails: 0, ends: "far" }] as const) {
    const props = { id: "sways", from: STAGE_START, body: "a", opens: 0.5, seconds: 0.5, overlap: 0.2, closes: 0.25, passes, ...form };
    const named = secondsOf(AutoMovieMotionDance.sway(props));
    const compact = AutoMovieMotionDance.sway({ ...props, numbered: false });
    const beats = "aside" in form ? 2 * passes + 2 : passes + 1;
    for (let index = 1; index <= beats; ++index) {
      assert.equal(named(`beat${index}`), index / 2);
      assert.equal(named(`up${index}`), index / 2 + 0.25);
    }
    assert.equal(named("end"), beats / 2 + 0.5);
    assert.equal(secondsOf(compact)("end"), named("end"));
    assert.deepEqual(compact.statements.filter(({ type }) => type === "instant").map(({ id }) => id), ["begin", "still", "stood", "end"]);
  }
});

test("sway hands its passes to a cycle and names every beat and rise", (): void => {
  type Vertical = Omit<AutoMovieMotionDance.ISway, "aside" | "trails" | "ends">;
  expectTypeOf<Vertical>().toExtend<AutoMovieMotionDance.ISway>();
  expectTypeOf<Vertical & { ends: "far" }>().not.toExtend<AutoMovieMotionDance.ISway>();
  expectTypeOf<Vertical & { trails: number }>().not.toExtend<AutoMovieMotionDance.ISway>();
  expectTypeOf<Vertical & { aside: number; ends: "far"; trails: number }>().toExtend<AutoMovieMotionDance.ISway>();
  expectTypeOf<Vertical & { aside: number }>().not.toExtend<AutoMovieMotionDance.ISway>();
  const lateral = AutoMovieMotionDance.sway({ id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, overlap: 0.2, passes: 3, ends: "far", closes: 0.4, aside: 0.05, trails: 0, sinks: 0.02 });
  const lateralCycle = findStatement(lateral, "way", "sways", "way", "pass");
  assert.ok(lateralCycle.type === "cycle");
  const bothBeats = { type: "sum", terms: [{ value: 0.5, factor: 2 }] };
  assert.deepEqual(lateralCycle.period, { least: bothBeats, most: bothBeats });
  assert.deepEqual(lateralCycle.until, { type: "passes", count: 3 });
  for (const name of ["still", "beat1", "up1", "beat8", "up8", "stood", "end"] as const) {
    assert.ok(lateral.statements.some((statement) => statement.type === "instant" && statement.id === name), `missing ${name}`);
  }

  const vertical = AutoMovieMotionDance.sway({ id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, overlap: 0.2, passes: 7, closes: 0.4, sinks: 0.03 });
  const verticalCycle = findStatement(vertical, "way", "sways", "way", "pass");
  assert.ok(verticalCycle.type === "cycle");
  assert.deepEqual(verticalCycle.period, { least: 0.5, most: 0.5 });
  assert.deepEqual(verticalCycle.until, { type: "passes", count: 7 });

  const still = AutoMovieMotionDance.sway({ id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, overlap: 0.2, passes: 7, closes: 0.4 });
  const stillWay = findStatement(still, "way");
  assert.ok(stillWay.type === "group");
  assert.deepEqual(stillWay.statements.map(({ id }) => id), ["stands"]);
});

test("a moving sway names its opening poses on the entry course's clock", () => {
  for (const numbered of [true, false]) {
    const dance = AutoMovieMotionDance.sway({
      id: "sway", from: STAGE_START, body: "a", numbered, passes: 2, sinks: 0.03,
      opens: { type: "drawn", law: "even", mean: 0.6, deviation: 0.04, per: "body", key: "opening" },
      seconds: 0.5, overlap: 0.2, closes: 0.4,
    });
    for (const name of numbered ? ["still", "beat1"] : ["still"]) {
      const moment = findStatement(dance, name);
      assert.ok(moment.type === "instant");
      assert.deepEqual(moment.bounds, [{ after: at(`@Dance/way/enters/${name}`), least: 0, most: 0 }]);
      assert.equal(findStatement(dance, "way", "enters", name).type, "instant");
    }
    assert.equal(dance.statements.some(({ id }) => id === "beat1"), numbered);
  }
});

test.each([0, 0.35])("each later pose of a sway sets out as early as an overlap of %d states", (overlap): void => {
  const dance = AutoMovieMotionDance.sway({
    id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, overlap, passes: 2, closes: 0.4, aside: 0.05, trails: 0, sinks: 0.02,
  });
  const cycle = findStatement(dance, "way", "sways", "way", "pass");
  assert.ok(cycle.type === "cycle");
  const overlaps = cycle.members.flatMap(({ statements }) => statements.flatMap((one) =>
    one.type === "goal" && one.approach && "overlap" in one.approach ? [one.approach.overlap] : []));
  assert.deepEqual(overlaps, [overlap, overlap, overlap]);
});

test("who sways stands on both feet but for the parts that are free", (): void => {
  const standing = (free?: readonly string[]) => {
    const stands = findStatement(AutoMovieMotionDance.sway({
      id: "sways", from: STAGE_START, body: "a", opens: 0.8, seconds: 0.5, overlap: 0.2, passes: 1, closes: 0.4, aside: 0.05, trails: 0, ...(free === undefined ? {} : { free }),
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
    id: "sway", from: STAGE_START, body, opens: 0.5, seconds: 0.5, overlap: 0.2, passes,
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
      id: "sway", from: STAGE_START, body, opens: 0.5, seconds: 0.5, overlap: 0.2, closes: 0.25,
      ...(kind === "far" ? { passes: 0, aside: 0.06, trails: 0, ends: "far" as const }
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
        id: "sway", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, overlap: 0.2, passes,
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

test("the weight goes over the part of the other foot that a step states, whatever came down before", () => {
  for (const [ball, bears] of [[false, "Sole"], [true, "ToePads"], [true, "Sole"]] as const) {
    const dance = AutoMovieMotionDance.steps({
      id: "dances", from: STAGE_START, body: "a", by: "scene", lift: 0.06, closes: null,
      opening: { left: "off one", right: "off two" },
      steps: [
        { name: "one", at: 0.8, side: "left", until: "off three", foot: { x: 0.25 }, air: 0.3, bears: "Sole", facing: 0, ball },
        { name: "two", at: 1.5, side: "right", until: null, foot: { x: 0.25 }, air: 0.3, bears, facing: 0 },
        { name: "three", at: 2.2, side: "left", until: null, foot: {}, air: 0.3, bears: "Sole", facing: 0 },
      ],
    });
    const support = (index: number) => {
      const goal = findStatement(dance, "way", `named0At${index}`);
      assert.ok(goal.type === "goal" && goal.aim.type === "frame" && goal.aim.frame.type === "body");
      const site = goal.aim.in;
      assert.ok(site.type === "offset" && site.from.type === "body");
      return site.from.frame;
    };
    const landed = ball ? "leftToePads" : "leftSole";
    assert.deepEqual([0, 2, 3, 5, 6].map(support), ["rightSole", landed, `left${bears}`, "rightSole", "rightSole"]);
  }
});
