import assert from "node:assert/strict";
import { test } from "vitest";

import { walkHelpers } from "../../../internal/locomotion/walkHelpers";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionLegs } from "./AutoMovieMotionLegs";
import { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

useStageCompiler();

const DEFAULTS = { loads: 0.35, shared: 0.22, lifts: 0.055, on: AutoMovieMotionWalk.ROLLS, arms: { swings: 0.28, out: 0.41 } } as const;
const walk = { by: "leg", seconds: 0.6, ...DEFAULTS, steps: walkHelpers.along({ legs: [{ z: 2, steps: 3 }] }) } as const;

/** Seconds from one beat to the next, by the name of the later one. */
const secondsOf = (shared?: number): Readonly<Record<string, unknown>> =>
  Object.fromEntries(
    walkHelpers.parts({ ...walk, body: "a", stood: STAGE_START, ...(shared === undefined ? {} : { shared }) }).beats.map(
      ({ name, arrives }) => [name, arrives],
    ),
  );

test("both feet bear for the stated share of a step", (): void => {
  assert.deepEqual(secondsOf(), secondsOf(0.22));
  const { off2, mid2, land2 } = secondsOf(0.4);
  assert.ok(Math.abs((off2 as number) - 0.24) <= 1e-12);
  assert.ok(Math.abs((mid2 as number) - 0.18) <= 1e-12 && mid2 === land2);
});

test("the parts of a sole come down and leave one after the other, and a foot that stays keeps both", (): void => {
  const steps = [{ side: "left", z: 0.5 }, { side: "right", z: 1 }, { side: "left", z: 1 }] as const;
  const on = [{ part: "Heel", bears: "first" }, { part: "ToePads", bears: "last" }] as const;
  const { beats, contacts, balanced } = walkHelpers.parts({ ...DEFAULTS, steps, by: "leg", seconds: 0.6, body: "a", stood: STAGE_START, on, still: 0, settles: 0.5 });
  assert.deepEqual(beats.map(({ name }) => name), ["off1", "mid1", "land1", "off2", "mid2", "land2", "off3", "mid3", "land3", "settled"]);
  assert.deepEqual(balanced.map(({ from, to }) => [from, to]), [["begin", "off1"], ["settled", null]]);
  assert.deepEqual(contacts(null).map(({ from, to, sets }) => [from, to, sets]), [
    ["begin", "off1", null], ["begin", "off1", null], ["begin", "land1", null], ["begin", "off2", null],
    ["land1", "land2", null], ["off2", "off3", "land1"], ["land2", null, null], ["off3", null, "land2"], ["land3", null, null], ["settled", null, "land3"],
  ]);
});

test("a part of a sole that bears while the person stands is up on the way", (): void => {
  const steps = [{ side: "left", z: 0.5 }, { side: "right", z: 0.5 }] as const;
  const { contacts } = walkHelpers.parts({ ...DEFAULTS, steps, by: "leg", seconds: 0.6, body: "a", stood: STAGE_START, on: [{ part: "Heel", bears: "still" }] });
  assert.deepEqual(contacts(null).map(({ from, to }) => [from, to]), [["begin", "off1"], ["begin", "off1"], ["land2", null], ["land2", null]]);
});

const contactsOf = (way: Partial<AutoMovieMotionWalk.IWalk> & Pick<AutoMovieMotionWalk.IWalk, "steps">) =>
  walkHelpers.parts({ ...DEFAULTS, by: "leg", seconds: 0.6, body: "a", stood: STAGE_START, ...way }).contacts(null);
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
  const hold = walkHelpers.parts({ ...walk, body: "a", stood: STAGE_START, on: "Sole" }).contacts(null)[0]!.hold;
  for (const contact of contactsOf({ steps: walk.steps, hold })) assert.deepEqual(contact.hold, hold);
  const climbed = walkHelpers.stairs({ count: 3, riser: 0.17, tread: 0.28, front: 0.2 });
  assert.equal(climbed.on, "Sole");
  assert.equal("lowers" in climbed, false);
  assert.equal("sinks" in climbed, false);
});

/** The turn to the left that the beats state for a frame, by the name of the beat. */
const facings = (way: Partial<AutoMovieMotionWalk.IWalk>, frame?: "chest"): Readonly<Record<string, unknown>> =>
  Object.fromEntries(
    walkHelpers.parts({ ...DEFAULTS, steps: walk.steps, by: "leg", seconds: 0.6, body: "a", stood: STAGE_START, ...way }).beats.map(({ name, root, named }) => [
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
  for (const way of [{}, { arms: null }, { trunk: null }, { trunk: { pelvis: 0, chest: 0 } }]) {
    // A declaration that is kept as JSON has no -0.
    for (const [name, turn] of Object.entries(facings(way))) assert.ok(turn === undefined || Object.is(turn, 0), `${name} turns by ${Object.is(turn, -0) ? "-0" : turn}`);
    assert.ok(Object.values(facings(way, "chest")).every((turn) => turn === undefined));
  }
  near(facings({ trunk: AutoMovieMotionWalk.TRUNK }, "chest").land1, -AutoMovieMotionWalk.TRUNK.chest);
});

test("even steps roll within a pass, emit authored periodic knee bases when supplied, scale carrier tolerance by leg length, and end where both feet last landed", (): void => {
  const gait = { body: "a", stood: STAGE_START, begins: "walks/begin", stops: "walks/end", by: "scene", step: 0.5, count: 4, seconds: 0.5, shared: 0.2, lifts: 0.05 } as const;
  const { ends, count, beside, period, carrier } = walkHelpers.cycle(gait);
  assert.equal(count, 2);
  assert.deepEqual(period, { least: 1, most: 1 });
  assert.deepEqual(carrier?.tolerance?.distance, { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: 0.032 });
  assert.deepEqual(ends.map(({ id, phase }) => [id, phase]), [["right", 0], ["left", 0.5]]);
  // Without an authored `limb`, no hard-coded knee angles are invented in motions.
  for (const { contacts, limb } of ends) {
    assert.deepEqual(contacts.map(({ from, to }) => [from, to]), [[0.4, 0.9], [0.5, 1]]);
    assert.equal(limb, null);
  }
  const withLimb = walkHelpers.cycle({ ...gait, limb: { stance: 5, swing: 30 } });
  for (const { id, limb } of withLimb.ends) {
    assert.notEqual(limb, null);
    assert.equal(limb?.body, "a");
    assert.deepEqual(limb?.keys[0]?.values, limb?.keys.at(-1)?.values);
    assert.equal(limb?.keys[1]?.values[0]?.of, `${id}LowerLeg`);
    assert.equal(limb?.keys[0]?.values[0]?.value, 5);
    assert.equal(limb?.keys[1]?.values[0]?.value, 30);
  }
  // At the begin and at the end each foot has its heel and its toes.
  assert.equal(beside.length, 8);
  assert.equal(beside.filter(({ to }) => to === null).length, 4);
  // Without `on`, cycle rolls heel-to-toes regardless of step sign; backward roll is explicit.
  const backDefault = walkHelpers.cycle({ ...gait, step: -0.5 });
  assert.deepEqual(backDefault.ends[0].contacts.map(({ b }) => b), [onPart("a", "rightHeel"), onPart("a", "rightToePads")]);
  const backExplicit = walkHelpers.cycle({ ...gait, step: -0.5, on: AutoMovieMotionWalk.BACK });
  assert.deepEqual(backExplicit.ends[0].contacts.map(({ b }) => b), [onPart("a", "rightToePads"), onPart("a", "rightHeel")]);
});

/** A walker with two legs that goes so many even steps of 0.16 m, one each half second. */
const evenSteps = (count: number) => playActs(stepsEvenly(count));
const stepsEvenly = (count: number): Parameters<typeof playActs>[0] => ({
  bodies: [GROUND, placeWalker({ id: "walker", legs: 2, height: 0.52, speed: 0 })],
  statements: [AutoMovieMotionPassage.steps({
    ...walkHelpers.cycle({
      body: { id: "walker", names: { leftSole: "foot0", rightSole: "foot1" } }, stood: STAGE_START, begins: "walks/begin", stops: "walks/end",
      by: "scene", step: 0.16, count, seconds: 0.5, on: "Sole", hold: AutoMovieMotionLegs.STANDS, lifts: 0.02,
    }),
    id: "walks", from: STAGE_START,
  })],
});

test("both feet stand before the first even step and after the last one", (): void => {
  const { frame, second, motion, report } = evenSteps(2);
  const end: number = second("walks/end");
  const stands = motion.relations.map(({ statement, interval }) => ({
    at: statement.path.join("/"), interval, told: report.statements.filter((one) => one.statement.path.join("/") === statement.path.join("/")).map(({ answers }) => answers),
  }));
  for (const [foot, goes] of [["foot1", 0.16], ["foot0", 0.32]] as const) {
    const stood = frame("walker", foot, 0).position;
    const places = [0.9, 1, 1.1, 1.25, end].map((at) => ({ at, trunk: frame("walker", null, at).position, [foot]: frame("walker", foot, at).position }));
    assertNear(distanceOf(frame("walker", foot, 0.04).position, stood), 0, `${foot} before it leaves`);
    assertNear(distanceOf(frame("walker", foot, end).position, { ...stood, z: stood.z + goes }), 0, `${foot} at the end ${JSON.stringify({ stood, places, stands })}`);
  }
});

test("foot number n of even steps stands n steps ahead in every pass", (): void => {
  const { motion, frame } = drawActs(stepsEvenly(6)).played;
  const stands = motion.relations.filter(({ statement }) => statement.path.includes("pass"))
    .map(({ statement, interval }) => ({ foot: statement.path.at(-1)!.startsWith("left") ? "foot0" : "foot1", middle: (interval.start + interval.end) / 2 }))
    .sort((a, b) => a.middle - b.middle);
  assert.equal(stands.length, 6);
  for (const [index, { foot, middle }] of stands.entries())
    assertNear(frame("walker", foot, middle).position.z - frame("walker", foot, 0).position.z, (index + 1) * 0.16, `the way of foot ${index + 1}`, 0.002);
});

test.each([4, 12])("of %d even steps each foot is passed half way through its stand, and the body rests between the last two", (count): void => {
  const feet = { left: "foot0", right: "foot1" } as const;
  const { motion, frame, second } = evenSteps(count);
  const ahead = (part: string | null, at: number): number => frame("walker", part, at).position.z;
  const stands = motion.relations.filter(({ statement }) => statement.path.includes("pass"))
    .map(({ statement, interval }) => ({ foot: feet[statement.path.at(-1)!.startsWith("left") ? "left" : "right"], middle: (interval.start + interval.end) / 2 }))
    .sort((a, b) => a.middle - b.middle);
  assert.equal(stands.length, count);
  // Behind the last foot the body comes to rest.
  for (const [index, { foot, middle }] of stands.slice(0, -1).entries())
    assertNear(ahead(null, middle), ahead(foot, middle), `the body over foot ${index + 1}`, 0.02);
  const end: number = second("walks/end");
  assertNear(ahead(null, end), (ahead(feet.left, end) + ahead(feet.right, end)) / 2, "the body between both feet", 0.02);
});

test("walk parts declare arm swings as palm goals, hang arms on the final landing, and leave leg solving to the compiler", (): void => {
  const { beats } = walkHelpers.parts({ ...walk, body: "a", stood: STAGE_START });
  const mid1 = beats.find(({ name }) => name === "mid1")!;
  assert.equal(mid1.joints.length, 0);
  const land1 = beats.find(({ name }) => name === "land1")!;
  assert.equal(land1.named.filter(({ frame }) => frame.type === "body" && (frame.frame ?? "").endsWith("Palm")).length, 2);
  assert.equal(land1.joints.length, 0);
  const last = beats.find(({ name }) => name === `land${walk.steps.length}`)!;
  assert.equal(last.named.some(({ frame }) => frame.type === "body" && (frame.frame ?? "").endsWith("Palm")), false);
  assert.ok((last.bends ?? []).length >= 8);
});

test("along and turns follow the stated step counts and divide large turn angles without wrapping", (): void => {
  const steps = walkHelpers.along({ legs: [{ z: 2, steps: 2 }, { x: 2, z: 2, turn: 90, steps: 2, turns: 2 }], ends: { degrees: 0, steps: 2 } });
  // 2 on leg 1 + 1 close + (2 + 1) turn + 2 on leg 2 + 1 close + (2 + 1) end turn = 12
  assert.equal(steps.length, 12);
  assert.equal(steps[7]?.turn, 90);
  // Zero displacement keeps the previous heading without degeneracy.
  const inPlace = walkHelpers.along({ legs: [{ x: 0, z: 0, steps: 2 }] });
  assert.deepEqual(inPlace.map(({ turn }) => turn), [0, 0, 0]);
  // Sideward stride with authored facing keeps facing along the side step.
  const sideward = walkHelpers.along({ legs: [{ x: 2, z: 0, steps: 2 }], faces: 0, closes: true });
  assert.deepEqual(sideward.map(({ turn }) => turn), [0, 0, 0, 0]);
  assert.equal(walkHelpers.turns(90, 2).length, 3);
  assert.equal(walkHelpers.turns(90, 3).length, 4);
  assert.deepEqual(walkHelpers.turns(270, 4).map(({ turn }) => turn), [67.5, 135, 202.5, 270, 270]);
  assert.deepEqual(walkHelpers.turns(360, 4).map(({ turn }) => turn), [90, 180, 270, 360, 360]);
});

test("the last landing is told with the stated share, on a floor and on marks", (): void => {
  const sum = Object.values(secondsOf(0.4)).reduce((all: number, one) => all + (one as number), 0);
  assert.ok(Math.abs(walkHelpers.lasts({ ...walk, shared: 0.4 }) - sum) <= 1e-9);
  const to = onPart("tread", "top");
  const marks: readonly AutoMovieMotionWalk.IMark[] = [{ side: "left", to, lift: 0.05 }, { side: "right", to, lift: 0.05 }];
  const told = walkHelpers.marksLast({ marks, seconds: 0.6, shared: 0.4 });
  assert.ok(Math.abs(told - (0.35 + 0.36 + 0.24 + 0.36)) <= 1e-9);
});

test("walk plays through the SDK covering slope, waits, toes, passes, bobs, sinks, leans, arms, carries, order, and continuity", (): void => {
  const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
  const rest = playActs({ seconds: 0.1, gravity: 0, bodies: [body], declarations: [declaration], statements: [] });
  const palm = rest.frame("a", "rightPalm", 0).position;
  const bag = placeBox({ id: "bag", half: { x: 0.05, y: 0.08, z: 0.05 }, mass: 1, at: { ...palm, y: palm.y - 0.08 } });
  const played = playActs({
    bodies: [GROUND, body, bag], declarations: [declaration],
    statements: [
      AutoMovieMotionContact.hold({
        id: "holdsBag", from: STAGE_START, a: onPart("a", "rightPalm"), b: onPart("bag", "top"),
        hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, lasts: null, stance: UNSTATED,
      }),
      AutoMovieMotionWalk.walk({
        id: "walks", from: STAGE_START, body: "a", by: "leg", seconds: 0.6, ...DEFAULTS,
        steps: [
          { side: "left", z: 0.5, slope: 5, waits: 0.1 },
          { side: "right", z: 1.0, slope: 5 },
          { side: "left", z: 1.0 },
        ],
        toes: 8, passes: 0.04, lowers: -0.02, bobs: 0.03, sinks: 0.02, leans: 0.05,
        arms: { swings: 0.22, out: 0.41 }, carries: ["bag"],
      }),
    ],
  });
  const order = ["still", "off1", "mid1", "land1", "off2", "mid2", "land2", "off3", "mid3", "land3", "end"] as const;
  for (let i = 1; i < order.length; i++) {
    assert.ok(played.second(`walks/${order[i]}`) >= played.second(`walks/${order[i - 1]}`), `${order[i]} follows ${order[i - 1]}`);
  }
  const land3: number = played.second("walks/land3");
  assert.ok(played.frame("a", null, land3).position.z > 0.6, "walk advances body forward");
  assert.ok(played.frame("bag", "middle", land3).position.z > 0.5, "carried bag travels with walker");
  const join: number = played.second("walks/land1");
  assertNear(distanceOf(played.frame("a", null, join, "left").position, played.frame("a", null, join).position), 0, "walk join continuity", 0.005);
});

test("an absent support on one side does not pin that foot to the world before the first mark", (): void => {
  const { played, errors } = drawActs({
    seconds: 1,
    bodies: [GROUND, placeWalker({ id: "carrier", legs: 2, height: 0.52, speed: 0 })],
    statements: [AutoMovieMotionWalk.onMarks({
      id: "crossing", from: STAGE_START, body: { id: "carrier", names: { leftSole: "foot0", rightSole: "foot1" } },
      seconds: 0.6, shared: 0.25, loads: 0.3, rests: { left: onPart("absentPlatform", "top") },
      marks: [{ side: "left", to: worldAt({ x: 0.1, y: 0, z: 0.1 }), lift: 0.04 }],
    })],
  });
  const contacts = played.motion.relations.map(({ statement }) => statement.path.join("/"));
  assert.deepEqual(contacts, ["crossing/way/touch1", "crossing/way/touch2"]);
  assert.ok(errors.some(({ reason }) => reason.includes("absentPlatform")), JSON.stringify(errors));
});

test("onMarks plays through the SDK covering ground, rests, waits, leans, lift, until, order, and continuity", (): void => {
  const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
  const rest = playActs({ seconds: 0.1, gravity: 0, bodies: [body], declarations: [declaration], statements: [] });
  const leftStart = rest.frame("a", "leftSole", 0).position;
  const rightStart = rest.frame("a", "rightSole", 0).position;
  const played = playActs({
    bodies: [GROUND, body], declarations: [declaration],
    statements: [AutoMovieMotionWalk.onMarks({
      id: "marks", from: STAGE_START, body: "a", seconds: 0.6, shared: 0.25, loads: 0.3,
      ground: onPart("ground", "top"),
      rests: { left: worldAt({ ...leftStart, y: 0 }), right: worldAt({ ...rightStart, y: 0 }) },
      marks: [
        { side: "left", to: worldAt({ x: leftStart.x, y: 0, z: leftStart.z + 0.4 }), waits: 0.2, lift: 0.06, leans: 0.55 },
        { side: "right", to: worldAt({ x: rightStart.x, y: 0, z: rightStart.z + 0.4 }), lift: 0.06, leans: 0.5 },
      ],
    })],
  });
  for (const [a, b] of [["off1", "mid1"], ["mid1", "land1"], ["land1", "off2"], ["off2", "mid2"], ["mid2", "land2"]] as const) {
    assert.ok(played.second(`marks/${b}`) > played.second(`marks/${a}`), `${b} follows ${a}`);
  }
  const land1: number = played.second("marks/land1");
  assertNear(distanceOf(played.frame("a", "leftSole", land1).position, { x: leftStart.x, y: 0, z: leftStart.z + 0.4 }), 0, "left foot lands on mark", 0.02);
  assertNear(distanceOf(played.frame("a", null, land1, "left").position, played.frame("a", null, land1).position), 0, "onMarks join continuity", 0.005);

  const cut = playActs({
    seconds: 1.5, bodies: [GROUND, body], declarations: [declaration],
    statements: [AutoMovieMotionWalk.onMarks({
      id: "cut", from: STAGE_START, until: { ...STAGE_START, offset: 0.4 }, body: "a", seconds: 0.6, shared: 0.25, loads: 0.3,
      marks: [
        { side: "left", to: worldAt({ x: leftStart.x, y: 0, z: leftStart.z + 0.4 }), lift: 0.06 },
        { side: "right", to: worldAt({ x: rightStart.x, y: 0, z: rightStart.z + 0.8 }), lift: 0.06 },
      ],
    })],
  });
  assert.deepEqual(cut.motion.relations.map(({ statement }) => statement.path.join("/")), ["cut/way/touch0", "cut/way/touch1"]);
  assertNear(cut.motion.relations[0]!.interval.end, cut.second("cut/off1"), "first foot leaves before cancellation");
  assertNear(cut.motion.relations[1]!.interval.end, 0.4, "last contact ends at cancellation");
  for (const site of ["leftSole", "rightSole"])
    assertNear(distanceOf(cut.frame("a", site, 0.4, "left").position, cut.frame("a", site, 0.4).position), 0, `${site} at cancellation`);
  assert.ok(cut.frame("a", "rightSole", 1.3).position.z < rightStart.z + 0.5, "until cancels remaining marks");
});
