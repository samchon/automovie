import assert from "node:assert/strict";
import { test } from "vitest";

import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { sum } from "../../../internal/statement/sum";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertCutDeclaration } from "../../../internal/test/staging/assertCutDeclaration";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { courseGoals } from "../../../internal/test/staging/courseGoals";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { AutoMovieMotionStance } from "./AutoMovieMotionStance";

const START = { from: STAGE_START, body: "a" } as const;
const ENTRY = { lift: 0.054, seconds: { loads: 0.35, crosses: 0.7, lifts: 0.3, lands: 0.3, settles: 0.35 } } as const;
const STRIDE = { still: 0.2, loads: 0.3, swings: 0.4, bears: 0.3, sinks: 0.08, share: 0.8, lift: 0.086, landingShare: 0.45 } as const;
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
const [LEFT, RIGHT] = [["leftHeel", "leftToePads"], ["rightHeel", "rightToePads"]] as const;

test("who stands still keeps both feet, and the weight only where nothing else bears the body", (): void => {
  const still = (balanced: boolean) => readSupports(AutoMovieMotionStance.still({ ...START, id: "waits", lasts: 0.8, balanced }), "a");
  const weighs = ({ way }: readSupports.ISupports): number =>
    way.statements.filter((one) => one.type === "goal" && one.aim.type === "measure" && one.aim.measure.type === "support").length;
  for (const balanced of [true, false]) {
    const stands = still(balanced);
    assert.deepEqual(stands.beats, ["begin", "contact", "end"]);
    assert.deepEqual(stands.sites("contact"), FEET);
    assert.equal(stands.delay("end"), 0.8);
    assert.equal(weighs(stands), balanced ? 1 : 0);
  }
});

test("all four parts of both feet are held at one shifted moment of standing", () => {
  const { way } = readSupports(AutoMovieMotionStance.still({
    ...START, id: "waits", from: { ...STAGE_START, offset: 0.4 }, stood: { ...STAGE_START, offset: drawnAbout(0.1) }, lasts: 0.8, balanced: true,
  }), "a");
  const stood = { ...STAGE_START, offset: { type: "shared", id: "@Contact/stood.offset", number: drawnAbout(0.1) } } as const;
  const stands = way.statements.flatMap((one) => one.type === "relation" ? [[one.a, one.b]] : []);
  // Each part lies where it lay then, and not where it is as the act begins.
  assert.deepEqual(stands, FEET.map((part) => [facing({ type: "held", frame: onPart("a", part), at: stood }), facing(onPart("a", part))]));
});

test("each stated duration of a stance comes at its own beats and preserves the same supporting feet", () => {
  const entry = { ...START, ...ENTRY, id: "stance", still: 0.3, first: "left", left: { x: 0.1, z: 0.2 }, right: { x: -0.1, z: -0.15 } } as const;
  const before = readSupports(assertCutDeclaration(AutoMovieMotionStance.into, entry), "a");
  const loads = sum(0.3, 0.1);
  const seconds = { loads, crosses: 0.75, lifts: 0.28, lands: 0.23, settles: 0.5 };
  const after = readSupports(AutoMovieMotionStance.into({ ...entry, seconds }), "a");
  assert.deepEqual(["loads", "lift0", "set0", "loads1", "lift1", "set1", "stance"].map(after.delay),
    [loads, 0.28, 0.23, 0.75, 0.28, 0.23, 0.5]);
  assert.deepEqual(after.beats.map(after.sites), before.beats.map(before.sites));
  const stays = readSupports(AutoMovieMotionStance.into({ ...START, ...ENTRY, id: "stance", still: 0.3, first: "left", seconds }), "a");
  assert.deepEqual(stays.beats, ["begin", "still", "stance", "end"]);
  assert.equal(stays.delay("stance"), 0.5);
});

test("the chest follows the hips unless the final stance gives it a place of its own", () => {
  const stood = STAGE_START;
  const entry = {
    ...START, ...ENTRY, id: "stance", from: { ...STAGE_START, offset: 0.2 }, stood, still: 0.3,
    first: "left", left: { z: 0.2 }, hips: { x: 0.04, y: -0.03, z: 0.09 },
  } as const;
  const held = (value: number) => ({ type: "held", value });
  const read = (chest?: AutoMovieMotionStance.IInto["chest"]) => {
    const group = AutoMovieMotionStance.into({ ...entry, ...(chest === undefined ? {} : { chest }) });
    const { frame } = courseGoals(group, "a");
    const hips = frame("stance"), trunk = frame("stance", "chest");
    assert.deepEqual(hips.in, { type: "held", frame: onPart("a"), at: stood });
    assert.deepEqual(trunk.in, { type: "held", frame: onPart("a", "chest"), at: stood });
    assert.deepEqual([hips.hold?.x, hips.hold?.y, hips.hold?.z], [held(0.04), held(-0.03), held(0.09)]);
    assert.deepEqual([trunk.hold?.x, trunk.hold?.z], chest === undefined
      ? [held(0.04), held(0.09)] : [{ type: "open" }, held(-0.02)]);
    return readSupports(group, "a").way.statements.filter((item) => item.type === "relation");
  };
  assert.deepEqual(read(), read({ x: null, z: -0.02 }));
});

test("a foot passes at the stated height into a stance and on a step, and the hips land between both feet by the stated share", () => {
  for (const lift of [0.05, 0.12]) {
    const into = AutoMovieMotionStance.into({ ...START, ...ENTRY, id: "stance", still: 0.3, first: "right", right: { z: 0.2 }, lift });
    const step = assertCutDeclaration(AutoMovieMotionStance.step, { ...START, ...STRIDE, id: "steps", side: "right", to: { z: 0.2 }, lift });
    for (const [group, id] of [[into, "named2At2"], [step, "named1At2"]] as const) {
      const { aim } = findStatement(group, "way/" + id, "goal");
      assert.ok(aim.type === "frame");
      assert.deepEqual(aim.frame, onPart("a", "rightSole"));
      assert.deepEqual(aim.hold?.y, {
        type: "held", value: { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: lift },
      });
    }
  }
  for (const landingShare of [0.3, 0.6]) {
    const step = AutoMovieMotionStance.step({ ...START, ...STRIDE, id: "steps", side: "right", to: { z: 0.2 }, landingShare });
    for (const [id, share] of [["named0At3", landingShare], ["named0At4", STRIDE.share]] as const) {
      const { aim } = findStatement(step, "way/" + id, "goal");
      assert.ok(aim.type === "frame" && aim.in.type === "between");
      assert.deepEqual(aim.frame, { type: "mass", bodies: ["a"] });
      const [back, front] = aim.in.members;
      assert.deepEqual(back!.frame, facing(onPart("a", "leftToePads")));
      assert.deepEqual(front!.frame, facing(onPart("a", "rightSole")));
      assert.equal(numberOf(front!.weight), share);
      assert.equal(numberOf(back!.weight), 1 - share);
    }
  }
});

test("each foot of a stance leaves and lands in turn, and one that goes nowhere stays", (): void => {
  const both = readSupports(AutoMovieMotionStance.into({ ...START, ...ENTRY, id: "stance", still: 0.3, first: "left", left: { x: 0.1, z: 0.2 }, right: { x: -0.1, z: -0.15 } }), "a");
  // The weight goes over to the first foot between `set0` and `loads1`, while the heel behind comes up.
  assert.deepEqual(both.beats, ["begin", "still", "loads", "lift0", "set0", "loads1", "lift1", "set1", "stance", "end"]);
  const soles = ["leftSole", "rightSole"];
  assert.deepEqual(both.beats.map(both.sites), [FEET, FEET, RIGHT, RIGHT, ["leftSole", "rightToePads"], ["leftSole"], ["leftSole"], soles, soles, soles]);
  const one = readSupports(AutoMovieMotionStance.into({ ...START, ...ENTRY, id: "stance", still: 0.3, first: "right", left: { z: 0.2 } }), "a");
  assert.deepEqual(one.beats, ["begin", "still", "loads", "lift0", "set0", "stance", "end"]);
  const landed = ["leftSole", ...RIGHT];
  assert.deepEqual(one.beats.map(one.sites), [FEET, FEET, RIGHT, RIGHT, landed, landed, landed]);
});

test("a diagonal step halves both horizontal distances and sinks only from planting onward", () => {
  const step = (sinks: number) => {
    const group = AutoMovieMotionStance.step({
      ...START, ...STRIDE, id: "steps", side: "right", to: { x: -0.12, z: 0.36 }, sinks,
    });
    const { frame } = courseGoals(group, "a");
    const { x, z } = frame("passes", "rightSole").hold ?? {};
    assert.ok(x?.type === "held" && z?.type === "held");
    assert.deepEqual([numberOf(x.value), numberOf(z.value)], [-0.06, 0.18]);
    for (const beat of ["loads", "passes"]) assert.deepEqual(frame(beat).hold?.y, { type: "open" });
    for (const beat of ["plants", "over"]) {
      const y = frame(beat).hold?.y;
      assert.ok(y?.type === "held");
      assert.equal(numberOf(y.value), -sinks);
    }
    const { way } = readSupports(group, "a");
    return way.statements.filter((one) => one.type === "relation");
  };
  assert.deepEqual(step(0.05), step(0.09));
});

test("a step stands on the other foot until it plants, and then lets the heel behind come up", (): void => {
  const { beats, sites, delay } = readSupports(AutoMovieMotionStance.step({
    ...START, ...STRIDE, id: "steps", side: "left", to: { z: 0.35 },
  }), "a");
  assert.deepEqual(beats, ["begin", "still", "loads", "passes", "plants", "over", "end"]);
  const planted = ["leftSole", "rightToePads"];
  assert.deepEqual(beats.map(sites), [FEET, FEET, RIGHT, RIGHT, planted, planted, planted]);
  const half = sum({ value: 0.4, factor: 0.5 });
  assert.deepEqual(["still", "loads", "passes", "plants", "over"].map(delay), [0.2, 0.3, half, half, 0.3]);

  const still = { type: "table", by: "pause", rows: [{ at: 1, value: 0.4 }], otherwise: 0.2 } as const;
  const loads = { type: "drawn", law: "even", mean: 0.3, deviation: 0.01, per: "occurrence", key: "load" } as const;
  const swings = { ...loads, mean: 0.4, per: "body", key: "swing" } as const;
  const bears = { ...still, by: "settle", otherwise: 0.3 };
  const varied = readSupports(AutoMovieMotionStance.step({
    ...START, ...STRIDE, id: "steps", side: "left", to: { z: 0.35 }, still, loads, swings, bears,
  }), "a");
  assert.deepEqual(varied.beats, beats);
  assert.deepEqual(varied.beats.map(varied.sites), beats.map(sites));
  assert.deepEqual(["still", "loads", "over"].map(varied.delay), [still, loads, bears]);
  for (const beat of ["passes", "plants"]) {
    const timing = varied.delay(beat);
    assert.ok(typeof timing === "object" && timing.type === "sum");
    assert.deepEqual(timing.terms, [{ value: swings, factor: 0.5 }]);
    assert.equal(timing.terms[0]!.value, swings);
  }
});

test("equal settings keep separate draws for the wait, transfer, flight and recovery", () => {
  const draw = () => ({ type: "drawn", law: "even", mean: 0.4, deviation: 0.05, per: "occurrence" } as const);
  const still = draw(), loads = draw(), swings = draw(), bears = draw();
  const step = readSupports(AutoMovieMotionStance.step({
    ...START, ...STRIDE, id: "step", side: "left", to: { z: 0.2 }, still, loads, swings, bears,
  }), "a");
  assert.equal(step.delay("still"), still);
  assert.equal(step.delay("loads"), loads);
  assert.equal(step.delay("over"), bears);
  for (const beat of ["passes", "plants"]) {
    const half = step.delay(beat);
    assert.ok(typeof half === "object" && half.type === "sum");
    assert.equal(half.terms[0]!.value, swings);
    assert.equal(half.terms[0]!.factor, 0.5);
  }
  const lifts = draw(), lands = draw();
  const entry = readSupports(AutoMovieMotionStance.into({
    ...START, ...ENTRY, id: "entry", first: "left", left: { z: 0.2 }, still,
    seconds: { loads, lifts, lands, crosses: draw(), settles: bears },
  }), "a");
  assert.equal(entry.delay("lift0"), lifts);
  assert.equal(entry.delay("set0"), lands);
  assert.equal(entry.delay("stance"), bears);
});

test("a drawn quantity of a stance, a step or a tap has one name wherever the act uses it", (): void => {
  const into = AutoMovieMotionStance.into({
    ...START, ...ENTRY, id: "stance", still: 0.3, first: "left", left: { z: 0.2 }, right: { z: -0.15 },
    lift: drawnAbout(0.054), hips: { x: drawnAbout(0.04), z: drawnAbout(0.09) },
  });
  assert.deepEqual(sharedDraws(into), new Map([[0.054, "@Passage/lift"], [0.04, "@Passage/hips.x"], [0.09, "@Passage/hips.z"]]));
  const step = AutoMovieMotionStance.step({
    ...START, ...STRIDE, id: "steps", side: "right", to: { x: drawnAbout(-0.12), z: drawnAbout(0.36) },
    sinks: drawnAbout(0.08), share: drawnAbout(0.8), landingShare: drawnAbout(0.45),
  });
  assert.deepEqual(sharedDraws(step), new Map([
    [-0.12, "@Passage/right.x"], [0.36, "@Passage/right.z"], [0.08, "@Passage/sinks"], [0.8, "@Passage/share"], [0.45, "@Passage/landingShare"],
  ]));
  const taps = { ...START, id: "taps", side: "right", count: 2, cycle: drawnAbout(0.4), overlap: 0.2, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.19 } as const;
  assert.deepEqual(sharedDraws(AutoMovieMotionStance.tap({ ...taps, with: "sole", rests: drawnAbout(0.15) })),
    new Map([[0.4, "@Stance/tapCycle"], [0.15, "@Stance/soleRest"]]));
  assert.deepEqual(sharedDraws(AutoMovieMotionStance.tap({ ...taps, with: "toes", heelShare: drawnAbout(0.25) })),
    new Map([[0.4, "@Stance/tapCycle"], [0.25, "@Stance/heelShare"]]));
});

test.each(["left", "right"] as const)("a stance starting with the %s foot keeps the opposite support until the transfer", (first) => {
  const other = first === "left" ? "right" : "left";
  const stood = { ...STAGE_START, offset: 0.1 };
  const from = { ...STAGE_START, offset: 0.4 };
  const props = { ...START, ...ENTRY, id: "stance", first, from, stood, still: 0.2 };
  const both = readSupports(AutoMovieMotionStance.into({ ...props, [first]: { z: 0.25 }, [other]: { z: -0.15 } }), "a");
  assert.deepEqual(both.sites("loads"), [`${other}Heel`, `${other}ToePads`]);
  assert.deepEqual(both.sites("set0"), [`${first}Sole`, `${other}ToePads`].sort());
  assert.deepEqual(both.sites("loads1"), [`${first}Sole`]);
  assert.deepEqual(both.sites("set1"), ["leftSole", "rightSole"]);
  for (const [side, id, release] of [[first, "named2At2", "loads"], [other, "named2At5", "loads1"]] as const) {
    const goal = findStatement(both.way, id, "goal");
    assert.ok(goal.aim.type === "frame");
    assert.deepEqual(goal.aim.frame, onPart("a", side + "Sole"));
    assert.deepEqual(goal.approach?.from, { type: "instant", id: "@Passage/" + release });
  }
  // With only the other foot moving it takes the first slot. The stated first foot never leaves.
  const one = readSupports(AutoMovieMotionStance.into({ ...props, [other]: { z: 0.15 } }), "a");
  assert.deepEqual(one.beats, ["begin", "still", "loads", "lift0", "set0", "stance", "end"]);
  const stays = [`${first}Heel`, `${first}ToePads`];
  assert.deepEqual(one.sites("lift0"), stays);
  assert.deepEqual(one.sites("end"), [...stays, `${other}Sole`].sort());
  const fixed = one.way.statements.filter((item) => item.type === "relation")
    .filter(({ during }) => during.from.type === "instant" && during.from.id === "@Passage/begin" && during.to === null);
  assert.deepEqual(fixed.map(({ a }) => a), stays.map((part) => facing({ type: "held", at: stood, frame: onPart("a", part) })));
});

test.each([8, 16])("a tap cycle can keep %i passes without numbered instants", (count) => {
  const props = { ...START, id: "taps", side: "right", with: "sole", count, cycle: 0.4, overlap: 0.2, rests: 0.15, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.19 } as const;
  const taps = assertCutDeclaration(AutoMovieMotionStance.tap, { ...props, numbered: false });
  const numbered = AutoMovieMotionStance.tap(props);
  assert.deepEqual(taps.statements.filter(({ type }) => type === "instant").map(({ id }) => id), ["begin", "still", "over", "home", "end"]);
  assert.deepEqual(findStatement(taps, "way/beats/way", "group").statements.map(({ id }) => id), ["pass"]);
  const second = secondsOf(taps);
  const usual = secondsOf(numbered);
  for (const pass of [0, count - 1]) {
    const time = second({ type: "instant", id: `@${taps.label}/way/beats/way/tap`, pass });
    assertNear(time, 0.6 + pass * 0.55 + 0.4, "tap");
    assertNear(time, usual(`tap${pass}`), "numbered tap");
  }
  assertNear(second("end"), usual("end"), "end");
});

test.each(["left", "right"] as const)("the %s tap lifts the ball or the whole sole by the requested share of a leg", (side) => {
  for (const lifts of [0.04, 0.08]) {
    const start = { ...START, id: "taps", side, count: 2, cycle: 0.4, overlap: 0.2, still: 0.3, loads: 0.3, settles: 0.5, lifts };
    for (const mode of [{ with: "toes", heelShare: 0.25 }, { with: "sole", rests: 0.15 }] as const) {
      const taps = AutoMovieMotionStance.tap({ ...start, ...mode });
      const [foot] = findStatement(taps, "way/beats/way/pass", "cycle").members;
      const tip = onPart("a", side + (mode.with === "toes" ? "Toes" : "Sole"));
      const heights = foot!.statements.flatMap((one) => {
        if (one.type !== "goal" || one.aim.type !== "frame" || one.aim.frame.type !== "body" || one.aim.frame.frame !== tip.frame) return [];
        assert.deepEqual(one.aim.frame, tip);
        return [one.aim.hold?.y];
      });
      const expected = mode.with === "toes" ? [lifts, 0] : [lifts];
      assert.deepEqual(heights, expected.map((share) => ({
        type: "held", value: { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share },
      })));
    }
  }
});

test.each([0, 0.35])("a foot that taps sets out by the authored share %d before each beat arrives, over the stated share of its heel", (overlap) => {
  const taps = assertCutDeclaration(AutoMovieMotionStance.tap, { ...START, id: "taps", side: "right", with: "toes", heelShare: 0.4, count: 2, cycle: 0.4, overlap, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.038 });
  const [foot] = findStatement(taps, "way/beats/way/pass", "cycle").members;
  const approaches = foot!.statements.flatMap((one) => one.type === "goal" ? [one.approach?.overlap] : []);
  assert.deepEqual(approaches, [undefined, overlap]);
  const { aim } = findStatement(taps, "way/goes/way/named0At1", "goal");
  assert.ok(aim.type === "frame" && aim.in?.type === "between");
  const [other, heel] = aim.in.members;
  assert.deepEqual(other!.frame, facing(onPart("a", "leftSole")));
  assert.deepEqual(heel!.frame, facing(onPart("a", "rightHeel")));
  assertNear(numberOf(other!.weight), 0.6, "other foot");
  assertNear(numberOf(heel!.weight), 0.4, "tapping heel");
});

test.each(["left", "right"] as const)("the %s heel share changes the load without shifting the tap or its supports", (side) => {
  const other = side === "left" ? "right" : "left";
  const declare = (heelShare: number) => {
    const taps = AutoMovieMotionStance.tap({
      ...START, id: "taps", side, with: "toes", heelShare, count: 2, cycle: 0.4,
      overlap: 0.2, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.038,
    });
    const goes = readSupports(findStatement(taps, "way/goes", "group"), "a");
    assert.deepEqual(goes.sites("over"), [other + "Heel", other + "ToePads", side + "Heel"].sort());
    const { aim } = findStatement(goes.way, "named0At1", "goal");
    assert.ok(aim.type === "frame" && aim.in.type === "between");
    assert.deepEqual(aim.frame, { type: "mass", bodies: ["a"] });
    const [foot, heel] = aim.in.members;
    assert.deepEqual(foot!.frame, facing(onPart("a", other + "Sole")));
    assert.deepEqual(heel!.frame, facing(onPart("a", side + "Heel")));
    assertNear(numberOf(foot!.weight), 1 - heelShare, "bearing sole");
    assertNear(numberOf(heel!.weight), heelShare, "tapping heel");
    return {
      beats: findStatement(taps, "way/beats", "group"),
      times: ["still", "over", "up0", "tap0", "up1", "tap1", "home", "end"].map(secondsOf(taps)),
      supports: goes.beats.map(goes.sites),
    };
  };
  assert.deepEqual(declare(0.15), declare(0.4));
});

test("toes tap over a heel that stays, and a whole foot rests after each beat", (): void => {
  const tap = (by: "toes" | "sole") => {
    const taps = AutoMovieMotionStance.tap(
      by === "toes"
        ? { ...START, id: "taps", side: "right", with: "toes", heelShare: 0.25, count: 2, cycle: 0.4, overlap: 0.2, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.038 }
        : { ...START, id: "taps", side: "right", with: "sole", count: 2, cycle: 0.4, overlap: 0.2, rests: 0.15, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.19 },
    );
    const names = taps.statements.flatMap(({ type, id }) => (type === "instant" ? [id] : []));
    const [goes, comes] = ["goes", "comes"].map((id) => readSupports(findStatement(taps, `way/${id}`, "group"), "a"));
    const { members: [foot, ...others], period } = findStatement(taps, "way/beats/way/pass", "cycle");
    assertNear(numberOf(period.prefers), by === "toes" ? 0.4 : 0.55, `${by} cycle including rest`);
    assert.ok(goes && comes && foot && others.length === 0);
    // The seconds of a pass between which each part of the beating foot is down, out of all that it has.
    const downs = foot.statements.flatMap((one) => {
      if (one.type !== "relation") return [];
      const { from, to } = one.during;
      assert.ok(one.b.type === "offset" && one.b.from.type === "body" && from.type === "between" && to?.type === "between");
      return [[one.b.from.frame, ...[from, to].map(({ share }) => numberOf(share)), ...[from, to].map(({ of }) => numberOf(of))]];
    });
    return { names, seconds: names.map(secondsOf(taps)), goes, comes, downs };
  };
  const near = (seconds: readonly number[], wanted: readonly number[]): void => {
    assert.equal(seconds.length, wanted.length);
    for (const [index, second] of wanted.entries()) assertNear(seconds[index]!, second, `moment ${index}`);
  };
  const toes = tap("toes");
  assert.deepEqual(toes.names, ["begin", "still", "over", "up0", "tap0", "up1", "tap1", "home", "end"]);
  near(toes.seconds, [0, 0.3, 0.6, 0.8, 1, 1.2, 1.4, 1.9, 1.9]);
  assert.deepEqual(["still", "over"].map(toes.goes.sites), [FEET, [...LEFT, "rightHeel"]]);
  assert.deepEqual(toes.downs, []);
  assert.deepEqual(toes.comes.sites("begin"), ["rightToePads"]);
  const sole = tap("sole");
  assert.deepEqual(sole.names, ["begin", "still", "over", "up0", "tap0", "rested0", "up1", "tap1", "rested1", "home", "end"]);
  near(sole.seconds, [0, 0.3, 0.6, 0.8, 1, 1.15, 1.35, 1.55, 1.7, 2.2, 2.2]);
  assert.deepEqual(["still", "over"].map(sole.goes.sites), [FEET, LEFT]);
  assert.deepEqual(sole.downs, RIGHT.map((part) => [part, 0.4, 0.55, 0.55, 0.55]));
  assert.deepEqual(sole.comes.sites("begin"), RIGHT);
});
