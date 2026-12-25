import assert from "node:assert/strict";
import { test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

const walk = { by: "leg", seconds: 0.6, steps: AutoMovieMotionWalk.along({ legs: [{ z: 2, steps: 3 }] }) } as const;

/** Seconds from one beat to the next, by the name of the later one. */
const secondsOf = (shared?: number): Readonly<Record<string, unknown>> =>
  Object.fromEntries(
    AutoMovieMotionWalk.parts({ ...walk, body: "a", stood: STAGE_START, ...(shared === undefined ? {} : { shared }) }).beats.map(
      ({ name, arrives }) => [name, arrives],
    ),
  );

test("both feet bear for the stated share of a step, and for 0.22 of it where none is stated", (): void => {
  assert.deepEqual(secondsOf(), secondsOf(0.22));
  const { off2, mid2, land2 } = secondsOf(0.4);
  assert.ok(Math.abs((off2 as number) - 0.24) <= 1e-12);
  assert.ok(Math.abs((mid2 as number) - 0.18) <= 1e-12 && mid2 === land2);
});

test("the parts of a sole come down and leave one after the other, and a foot that stays keeps both", (): void => {
  const steps = [{ side: "left", z: 0.5 }, { side: "right", z: 1 }, { side: "left", z: 1 }] as const;
  const on = [{ part: "Heel", bears: "first" }, { part: "ToePads", bears: "last" }] as const;
  const { beats, contacts, balanced } = AutoMovieMotionWalk.parts({ steps, by: "leg", seconds: 0.6, body: "a", stood: STAGE_START, on, still: 0, settles: 0.5 });
  assert.deepEqual(beats.map(({ name }) => name), ["off1", "mid1", "land1", "off2", "mid2", "land2", "off3", "mid3", "land3", "settled"]);
  assert.deepEqual(balanced.map(({ from, to }) => [from, to]), [["begin", "off1"], ["settled", null]]);
  assert.deepEqual(contacts(null).map(({ from, to, sets }) => [from, to, sets]), [
    ["begin", "off1", null], ["begin", "off1", null], ["begin", "land1", null], ["begin", "off2", null],
    ["land1", "land2", null], ["off2", "off3", "land1"], ["land2", null, null], ["off3", null, "land2"], ["land3", null, null], ["settled", null, "land3"],
  ]);
});

test("a part of a sole that bears while the person stands is up on the way", (): void => {
  const steps = [{ side: "left", z: 0.5 }, { side: "right", z: 0.5 }] as const;
  const { contacts } = AutoMovieMotionWalk.parts({ steps, by: "leg", seconds: 0.6, body: "a", stood: STAGE_START, on: [{ part: "Heel", bears: "still" }] });
  assert.deepEqual(contacts(null).map(({ from, to }) => [from, to]), [["begin", "off1"], ["begin", "off1"], ["land2", null], ["land2", null]]);
});

const contactsOf = (way: Partial<AutoMovieMotionWalk.IWalk> & Pick<AutoMovieMotionWalk.IWalk, "steps">) =>
  AutoMovieMotionWalk.parts({ by: "leg", seconds: 0.6, body: "a", stood: STAGE_START, ...way }).contacts(null);
const [HEEL, PADS] = [{ part: "Heel", bears: "first" }, { part: "ToePads", bears: "last" }] as const;

test("a foot rolls heel-to-toes where nothing is stated, and follows a stated roll on the walk or a step", (): void => {
  const ahead = [{ side: "left", z: 0.5 }, { side: "right", z: 1 }, { side: "left", z: 1 }] as const;
  assert.deepEqual(contactsOf({ steps: ahead }), contactsOf({ steps: ahead, on: [HEEL, PADS] }));
  const back = ahead.map((step) => ({ ...step, z: -step.z }));
  // Absent, one roll for all; backward roll is stated explicitly.
  assert.deepEqual(contactsOf({ steps: back }), contactsOf({ steps: back, on: AutoMovieMotionWalk.ROLLS }));
  assert.deepEqual(contactsOf({ steps: back, on: AutoMovieMotionWalk.BACK }), contactsOf({ steps: back, on: [{ part: "ToePads", bears: "first" }, { part: "Heel", bears: "last" }] }));
  const mixed = [ahead[0], { ...ahead[1], on: AutoMovieMotionWalk.BACK }, ahead[2]] as const;
  assert.ok(contactsOf({ steps: mixed }).some(({ b, from }) => JSON.stringify(b) === JSON.stringify(onPart("a", "rightToePads")) && from === "land2"));
});

test("a stated hold is that of every part, and stairs are walked on the whole sole with open height", (): void => {
  const hold = AutoMovieMotionWalk.parts({ ...walk, body: "a", stood: STAGE_START, on: "Sole" }).contacts(null)[0]!.hold;
  for (const contact of contactsOf({ steps: walk.steps, hold })) assert.deepEqual(contact.hold, hold);
  const climbed = AutoMovieMotionWalk.stairs({ count: 3, riser: 0.17, tread: 0.28, front: 0.2 });
  assert.equal(climbed.on, "Sole");
  assert.equal("lowers" in climbed, false);
  assert.equal("sinks" in climbed, false);
});

/** The turn to the left that the beats state for a frame, by the name of the beat. */
const facings = (way: Partial<AutoMovieMotionWalk.IWalk>, frame?: "chest"): Readonly<Record<string, unknown>> =>
  Object.fromEntries(
    AutoMovieMotionWalk.parts({ steps: walk.steps, by: "leg", seconds: 0.6, body: "a", stood: STAGE_START, ...way }).beats.map(({ name, root, named }) => [
      name, (frame === undefined ? root : named.find((one) => JSON.stringify(one.frame) === JSON.stringify(onPart("a", frame))))?.facing,
    ]),
  );
const near = (value: unknown, degrees: number): void => assert.ok(Math.abs((value as number) - degrees) <= 1e-9, `${value} is not ${degrees}`);

test("at a landing the pelvis is ahead on the side of the foot, the chest on the other, and a step may override it", (): void => {
  const steps = [{ side: "left", z: 0.5 }, { side: "right", z: 1 }, { side: "left", z: 1 }] as const;
  const trunk = { pelvis: 3, chest: 8 };
  const [hips, chest] = [facings({ steps, trunk }), facings({ steps, trunk }, "chest")];
  // The left side is ahead of a body that has turned to the right.
  near(hips.land1, -3); near(chest.land1, 8); near(hips.land2, 3); near(chest.land2, -8);
  for (const turns of [hips, chest]) { near(turns.mid2, 0); near(turns.land3, 0); }
  // Per-step trunk overrides the walk's trunk without heuristics.
  const reversed = facings({ steps: [{ side: "left", z: -0.5, trunk: { pelvis: -3, chest: -8 } }, { side: "right", z: -1, trunk: null }, { side: "left", z: -1 }], trunk });
  near(reversed.land1, 3);
  near(reversed.land2, 0);
});

test("the trunk is not turned where nothing is stated, and turns when TRUNK is passed", (): void => {
  for (const way of [{}, { arms: null }, { trunk: null }]) {
    near(facings(way).land1, 0);
    assert.ok(Object.values(facings(way, "chest")).every((turn) => turn === undefined));
  }
  near(facings({ trunk: AutoMovieMotionWalk.TRUNK }, "chest").land1, -AutoMovieMotionWalk.TRUNK.chest);
});

test("even steps roll within a pass, emit periodic knee base warm-starts, scale carrier tolerance by leg length, and end where both feet last landed", (): void => {
  const gait = { body: "a", stood: STAGE_START, by: "scene", step: 0.5, count: 4, seconds: 0.5, shared: 0.2, lifts: 0.05 } as const;
  const { ends, count, beside, period, carrier } = AutoMovieMotionWalk.cycle(gait);
  assert.equal(count, 2);
  assert.deepEqual(period, { least: 1, most: 1 });
  assert.deepEqual(carrier?.tolerance?.distance, { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: 0.032 });
  assert.deepEqual(ends.map(({ id, phase }) => [id, phase]), [["right", 0], ["left", 0.5]]);
  for (const { id, contacts, limb } of ends) {
    assert.deepEqual(contacts.map(({ from, to }) => [from, to]), [[0.4, 0.9], [0.5, 1]]);
    assert.notEqual(limb, null);
    assert.equal(limb?.body, "a");
    assert.deepEqual(limb?.keys[0]?.values, limb?.keys.at(-1)?.values);
    assert.equal(limb?.keys[1]?.values[0]?.of, `${id}LowerLeg`);
    assert.ok((limb?.keys[1]?.values[0]?.value as number) > (limb?.keys[0]?.values[0]?.value as number));
  }
  const withoutLimb = AutoMovieMotionWalk.cycle({ ...gait, limb: null });
  for (const { limb } of withoutLimb.ends) assert.equal(limb, null);
  // At the begin and at the end each foot has its heel and its toes.
  assert.equal(beside.length, 8);
  assert.equal(beside.filter(({ to }) => to === null).length, 4);
  // Without `on`, cycle rolls heel-to-toes regardless of step sign; backward roll is explicit.
  const backDefault = AutoMovieMotionWalk.cycle({ ...gait, step: -0.5 });
  assert.deepEqual(backDefault.ends[0].contacts.map(({ b }) => b), [onPart("a", "rightHeel"), onPart("a", "rightToePads")]);
  const backExplicit = AutoMovieMotionWalk.cycle({ ...gait, step: -0.5, on: AutoMovieMotionWalk.BACK });
  assert.deepEqual(backExplicit.ends[0].contacts.map(({ b }) => b), [onPart("a", "rightToePads"), onPart("a", "rightHeel")]);
});

test("walk parts declare standard arm swings as joint bends and warm-start swing knees at mid-step", (): void => {
  const { beats } = AutoMovieMotionWalk.parts({ ...walk, body: "a", stood: STAGE_START });
  const mid1 = beats.find(({ name }) => name === "mid1")!;
  assert.equal(mid1.joints.length, 1);
  assert.deepEqual(mid1.joints[0]?.keys[0]?.values.map(({ of }) => of), ["rightUpperLeg", "rightLowerLeg"]);
  const land1 = beats.find(({ name }) => name === "land1")!;
  assert.equal(land1.named.some(({ frame }) => frame.type === "body" && (frame.frame ?? "").endsWith("Palm")), false);
  assert.ok((land1.bends ?? []).some(({ coordinate }) => coordinate.of === "leftUpperArm" && coordinate.axis === "x"));
  assert.ok((land1.bends ?? []).some(({ coordinate }) => coordinate.of === "rightUpperArm" && coordinate.axis === "x"));
  // When lateral `out` is stated, palm goals stay with a joint-space arm base warm-start.
  const wide = AutoMovieMotionWalk.parts({ ...walk, body: "a", stood: STAGE_START, arms: { swings: 0.34, out: 0.59 } });
  const wideLand1 = wide.beats.find(({ name }) => name === "land1")!;
  assert.equal(wideLand1.named.filter(({ frame }) => frame.type === "body" && (frame.frame ?? "").endsWith("Palm")).length, 2);
  assert.equal(wideLand1.joints.length, 1);
});

test("along and turns follow the stated step counts and divide large turn angles without wrapping", (): void => {
  const steps = AutoMovieMotionWalk.along({ legs: [{ z: 2, steps: 2 }, { x: 2, z: 2, steps: 2, turns: 2 }], ends: { degrees: 0, steps: 2 } });
  // 2 on leg 1 + 1 close + (2 + 1) turn + 2 on leg 2 + 1 close + (2 + 1) end turn = 12
  assert.equal(steps.length, 12);
  assert.equal(AutoMovieMotionWalk.turns(90, 2).length, 3);
  assert.equal(AutoMovieMotionWalk.turns(90, 3).length, 4);
  assert.deepEqual(AutoMovieMotionWalk.turns(270, 4).map(({ turn }) => turn), [67.5, 135, 202.5, 270, 270]);
  assert.deepEqual(AutoMovieMotionWalk.turns(360, 4).map(({ turn }) => turn), [90, 180, 270, 360, 360]);
});

test("the last landing is told with the stated share, on a floor and on marks", (): void => {
  const sum = Object.values(secondsOf(0.4)).reduce((all: number, one) => all + (one as number), 0);
  assert.ok(Math.abs(AutoMovieMotionWalk.lasts({ ...walk, shared: 0.4 }) - sum) <= 1e-9);
  const to = onPart("tread", "top");
  const marks: readonly AutoMovieMotionWalk.IMark[] = [{ side: "left", to }, { side: "right", to }];
  const told = AutoMovieMotionWalk.marksLast({ marks, seconds: 0.6, shared: 0.4 });
  assert.ok(Math.abs(told - (0.35 + 0.36 + 0.24 + 0.36)) <= 1e-9);
});
