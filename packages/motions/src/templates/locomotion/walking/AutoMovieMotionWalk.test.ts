import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieInstantReference, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { inTurn } from "../../../executable/cases/staged/inTurn";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { openingOf } from "../../../internal/test/openingOf";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertCourseJoins } from "../../../internal/test/staging/assertCourseJoins";
import { assertCutDeclaration } from "../../../internal/test/staging/assertCutDeclaration";
import { assertCutParity } from "../../../internal/test/staging/assertCutParity";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertMovingCut } from "../../../internal/test/staging/assertMovingCut";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRelationChange } from "../../../internal/test/staging/assertRelationChange";
import { assertSupportRate } from "../../../internal/test/staging/assertSupportRate";
import { compileActs } from "../../../internal/test/staging/compileActs";
import { courseGoals } from "../../../internal/test/staging/courseGoals";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { playInterrupted } from "../../../internal/test/staging/playInterrupted";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { resolveVaried } from "../../../internal/test/staging/resolveVaried";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { stageWork } from "../../../internal/test/staging/stageWork";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { walkSteps } from "../../../internal/test/walkSteps";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionVariation } from "../../../primitives/variation/AutoMovieMotionVariation";
import { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

const executions = new Map<string, number>();
const { compiler } = useStageCompiler({
  observe({ name, type }) {
    if (type === "execute" && name.startsWith("stagingCompilation."))
      executions.set(name, (executions.get(name) ?? 0) + 1);
  },
});

/** Declared numbers are the same but for the last digits of their sum. */
const near = (value: unknown, expected: number): void => assert.ok(Math.abs(numberOf(value) - expected) <= 1e-9, `${JSON.stringify(value)} is not ${expected}`);

const DEFAULTS = { still: 0.3, loads: 0.35, shared: 0.22, lifts: 0.055, on: AutoMovieMotionWalk.ROLLS, arms: { swings: 0.28, out: 0.41, ahead: 0.07, back: 0.8 } } as const;
const EVEN = { first: "right", loads: 0.35, lowers: -0.035, on: AutoMovieMotionWalk.ROLLS } as const;
const walk = { by: "leg", seconds: 0.6, ...DEFAULTS, ...inTurn(walkSteps.along({ legs: [{ z: 2, steps: 3 }] })) } as const;

/** The seconds of the moments of a walk, counted from its begin. */
const timed = (way: Partial<AutoMovieMotionWalk.IWalk> = {}) =>
  secondsOf(assertCutDeclaration(AutoMovieMotionWalk.walk, { ...walk, id: "walks", from: STAGE_START, body: "a", ...way }));

test("both feet bear for the stated share of a step", (): void => {
  const second = timed({ shared: 0.4 });
  // Of 0.6 s both feet bear for 0.24 s, and one foot swings for the other 0.36 s.
  near(second("off2") - second("land1"), 0.24);
  near(second("mid2") - second("off2"), 0.18);
  near(second("land2") - second("mid2"), 0.18);
});

test("a step that takes longer moves every later moment, and none before it", (): void => {
  const ids = ["off1", "land1", "off2", "land2", "off3", "land3", "end"];
  // It stands for 0.3 s and loads for 0.35 s. Each foot then swings for 0.468 s, and both bear for 0.132 s.
  const plain = ids.map(timed());
  for (const [index, second] of [0.65, 1.118, 1.25, 1.718, 1.85, 2.318, 2.918].entries()) near(plain[index], second);
  const [first, second, ...others] = walk.steps;
  const slower = ids.map(timed({ steps: [first!, { ...second!, seconds: 1 }, ...others] }));
  // Both feet bear for 0.22 s before the second step, which lands 0.4 s later than before.
  for (const [index, later] of [0, 0, 0.088, 0.4, 0.4, 0.4, 0.4].entries()) near(slower[index]! - plain[index]!, later);
  const waits = ids.map(timed({ steps: [first!, { ...second!, waits: 0.5 }, ...others] }));
  for (const [index, later] of [0, 0, 0.5, 0.5, 0.5, 0.5, 0.5].entries()) near(waits[index]! - plain[index]!, later);
});

const declaredWalk = (way: Partial<AutoMovieMotionWalk.IWalk>) =>
  AutoMovieMotionWalk.walk({ ...walk, id: "walks", body: "a", from: STAGE_START, ...way });
const beatName = (at: IAutoMovieInstantReference | null | undefined): string | null => {
  if (at === null || at === undefined) return null;
  assert.ok(at.type === "instant" && at.id.startsWith("@Passage/"));
  assert.equal(at.offset, undefined);
  return at.id.slice("@Passage/".length);
};
const contactsOf = (way: Partial<AutoMovieMotionWalk.IWalk>) =>
  findStatement(declaredWalk(way), "way", "group").statements.filter((one) => one.type === "relation");

test("the parts of a sole come down and leave one after the other, and a foot that stays keeps both", (): void => {
  const ahead = inTurn([{ side: "left", z: 0.5 }, { side: "right", z: 1 }, { side: "left", z: 1 }]);
  const on = [{ part: "Heel", bears: "first" }, { part: "ToePads", bears: "last" }] as const;
  const { beats, way } = readSupports(declaredWalk({ ...ahead, on, still: 0, settles: 0.5 }), "a");
  assert.deepEqual(beats, ["begin", "off1", "mid1", "land1", "off2", "mid2", "land2", "off3", "mid3", "land3", "settled", "end"]);
  const balanced = way.statements.flatMap((goal) => {
    if (goal.type !== "goal" || goal.aim.type !== "measure" || goal.aim.measure.type !== "support") return [];
    assert.ok(goal.when.type === "interval");
    return [[beatName(goal.when.from), beatName(goal.when.to)]];
  });
  assert.deepEqual(balanced, [["begin", "off1"], ["settled", null]]);
  const contacts = way.statements.filter((one) => one.type === "relation");
  assert.deepEqual(contacts.map(({ during, begin }) => [beatName(during.from), beatName(during.to), beatName(begin?.approach?.from)]), [
    ["begin", "off1", null], ["begin", "off1", null], ["begin", "land1", null], ["begin", "off2", null],
    ["land1", "land2", null], ["off2", "off3", "land1"], ["land2", null, null], ["off3", null, "land2"], ["land3", null, null], ["settled", null, "land3"],
  ]);
});

test("a part of a sole that bears while the person stands is up on the way", (): void => {
  const closing = inTurn([{ side: "left", z: 0.5 }, { side: "right", z: 0.5 }]);
  const contacts = contactsOf({ ...closing, on: [{ part: "Heel", bears: "still" }] });
  assert.deepEqual(contacts.map(({ during }) => [beatName(during.from), beatName(during.to)]), [["begin", "off1"], ["begin", "off1"], ["land2", null], ["land2", null]]);
});

const [HEEL, PADS] = [{ part: "Heel", bears: "first" }, { part: "ToePads", bears: "last" }] as const;

test("a foot rolls heel-to-toes where nothing is stated, and follows a stated roll on the walk or a step", (): void => {
  const ahead = inTurn([{ side: "left", z: 0.5 }, { side: "right", z: 1 }, { side: "left", z: 1 }]);
  assert.deepEqual(contactsOf(ahead), contactsOf({ ...ahead, on: [HEEL, PADS] }));
  const back = { ...ahead, steps: ahead.steps.map((step) => ({ ...step, z: -step.z })) };
  // Absent, one roll for all; backward roll is stated explicitly.
  assert.deepEqual(contactsOf(back), contactsOf({ ...back, on: AutoMovieMotionWalk.ROLLS }));
  assert.deepEqual(contactsOf({ ...back, on: AutoMovieMotionWalk.BACK }), contactsOf({ ...back, on: [{ part: "ToePads", bears: "first" }, { part: "Heel", bears: "last" }] }));
  const mixed = { ...ahead, steps: ahead.steps.map((step) => step.side === "right" ? { ...step, on: AutoMovieMotionWalk.BACK } : step) };
  const changed = contactsOf(mixed).find(({ during }) => beatName(during.from) === "land2");
  assert.deepEqual(changed?.b, facing(onPart("a", "rightToePads")));
});

test("a stated hold is that of every part", (): void => {
  const hold = contactsOf({ on: "Sole" })[0]!.hold;
  assert.ok(hold);
  for (const contact of contactsOf({ steps: walk.steps, hold })) assert.deepEqual(contact.hold, hold);
});

test("a heel can override the common hold without changing the pads, including before and after a cycle", () => {
  const heel = { turnX: { type: "open" }, turnZ: { type: "held", value: 0 } } as const;
  const hold = { turnX: { type: "held", value: 0 }, turnY: { type: "open" } } as const;
  const on = [{ part: "Heel", bears: "first", hold: heel }, { part: "ToePads", bears: "last" }] as const;
  const gait = { ...EVEN, on, hold, body: "a", by: "scene", step: 0.16, passes: 2, seconds: 0.5, shared: 0.22, lifts: 0.02 } as const;
  const steps = AutoMovieMotionWalk.evenSteps({ ...gait, stood: STAGE_START, begins: "walks/begin", stops: "walks/end" });
  for (const end of steps.ends) assert.deepEqual(end.contacts.map((one) => one.hold), [heel, hold]);
  assert.deepEqual(steps.beside.map((one) => one.hold), [heel, heel, heel, heel, hold, hold, hold, hold]);
  const start = { id: "walks", from: STAGE_START };
  const direct = AutoMovieMotionWalk.evenly({ ...gait, ...start });
  const composed = AutoMovieMotionPassage.steps({ ...steps, ...start });
  const contacts = [contactsOf({ on, hold }), ...[direct, composed].flatMap((group) => {
    const beside = findStatement(group, "way", "group").statements.filter((one) => one.type === "relation");
    const cycle = findStatement(group, "way/pass", "cycle");
    const passing = cycle.members.flatMap(({ statements }) => statements.filter((one) => one.type === "relation"));
    assert.deepEqual([beside.length, passing.length], [8, 4]);
    return [beside, passing];
  })];
  for (const relations of contacts) {
    const seen = new Set<string>();
    for (const relation of relations) {
      const { b } = relation;
      assert.ok(b.type === "offset" && b.from.type === "body" && b.from.frame);
      seen.add(b.from.frame);
      assert.deepEqual(relation.hold, b.from.frame.endsWith("Heel") ? heel : hold, b.from.frame);
    }
    assert.deepEqual([...seen].sort(), ["leftHeel", "leftToePads", "rightHeel", "rightToePads"]);
  }
});

test("marks keep departure, midpoint and landing in order across a wait and double support", () => {
  const mark = { lift: 0.06, leans: 0.5, to: worldAt({ x: 0, y: 0, z: 0.4 }) };
  const group = assertCutDeclaration(AutoMovieMotionWalk.onMarks, {
    id: "marks", from: STAGE_START, body: "a", seconds: 0.6, shared: 0.25, loads: 0.3,
    opening: { left: "off1", right: "off2" },
    marks: [
      { ...mark, side: "left", until: "off3" },
      { ...mark, side: "right", until: null, waits: 0.2 },
      { ...mark, side: "left", until: null, to: worldAt({ x: 0, y: 0, z: 0.8 }) },
    ],
  });
  const { beats } = readSupports(group, "a");
  assert.deepEqual(beats, ["begin", "off1", "mid1", "land1", "off2", "mid2", "land2", "off3", "mid3", "land3", "end"]);
  const second = secondsOf(group);
  const expected = [0, 0.3, 0.525, 0.75, 0.95, 1.175, 1.4, 1.55, 1.775, 2, 2];
  beats.forEach((name, index) => near(second(name), expected[index]!));
});

test("a sole that bears as a whole lies flat on a walk, in even steps and on marks, and a foot tips only over an edge", (): void => {
  const place = worldAt({ x: 0, y: 0, z: 0.4 });
  const marks = assertCutDeclaration(AutoMovieMotionWalk.onMarks, { id: "marks", from: STAGE_START, body: "a", seconds: 0.6, shared: 0.25, loads: 0.3, opening: { left: "off1", right: null }, marks: [{ side: "left", until: null, to: place, lift: 0.06, leans: 0.5 }] });
  const { ends } = AutoMovieMotionWalk.evenSteps({ ...EVEN, on: "Sole", body: "a", stood: STAGE_START, begins: "walks/begin", stops: "walks/end", by: "scene", step: 0.5, passes: 2, seconds: 0.5, shared: 0.2, lifts: 0.05 });
  const landed = findStatement(marks, "way/touch2", "relation");
  assert.deepEqual(landed.a, { ...place, shared: "@Passage/mark0" });
  const sole = ends[0].contacts[0];
  assert.ok(sole);
  for (const hold of [contactsOf({ steps: walk.steps, on: "Sole" }).at(-1)!.hold, sole.hold, landed.hold])
    for (const turn of ["turnX", "turnZ"] as const) assert.deepEqual(hold?.[turn], { type: "held", value: 0 }, turn);
  const [heel, pads] = ["leftHeel", "leftToePads"].map((part) =>
    contactsOf({ steps: walk.steps }).find(({ b }) => b.type === "offset" && b.from.type === "body" && b.from.body === "a" && b.from.frame === part) ?? assert.fail(part));
  assert.equal(heel!.hold?.turnX?.type, "open");
  assert.equal(pads!.hold?.turnX?.type, "bounded");
});

/** The turn to the left that the beats state for a frame, by the name of the beat. */
const facings = (way: Partial<AutoMovieMotionWalk.IWalk>, part?: "chest"): Readonly<Record<string, unknown>> => {
  const group = declaredWalk(way);
  const goals = courseGoals(group, "a");
  return Object.fromEntries(readSupports(group, "a").beats.map((name) => {
    const frame = goals.frames(name).find(({ frame }) => frame.type === "body" && frame.frame === part);
    const yaw = frame?.hold?.turnY;
    return [name, yaw?.type === "held" ? yaw.value : undefined];
  }));
};

test("at a landing the pelvis is ahead on the side of the foot, the chest on the other, and a step may override it", (): void => {
  const ahead = inTurn([{ side: "left", z: 0.5 }, { side: "right", z: 1 }, { side: "left", z: 1 }]);
  const trunk = { pelvis: 3, chest: 8 };
  const [hips, chest] = [facings({ ...ahead, trunk }), facings({ ...ahead, trunk }, "chest")];
  // The left side is ahead of a body that has turned to the right.
  near(hips.land1, -3); near(chest.land1, 8); near(hips.land2, 3); near(chest.land2, -8);
  for (const turns of [hips, chest]) { near(turns.mid2, 0); near(turns.land3, 0); }
  // Per-step trunk overrides the walk's trunk without heuristics.
  const reversed = facings({ ...inTurn([{ side: "left", z: -0.5, trunk: { pelvis: -3, chest: -8 } }, { side: "right", z: -1, trunk: null }, { side: "left", z: -1 }]), trunk });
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

test("even steps roll within a pass, emit authored periodic knee bases when supplied, scale the spread of the hips by leg length, and end where both feet last landed", (): void => {
  const gait = { ...EVEN, body: "a", stood: STAGE_START, begins: "walks/begin", stops: "walks/end", by: "scene", step: 0.5, passes: 2, seconds: 0.5, shared: 0.2, lifts: 0.05, lowers: -0.05 } as const;
  const { ends, count, beside, period, carrier, rests, arrives } = AutoMovieMotionWalk.evenSteps(gait);
  assert.equal(count, 2);
  near(period.least, 1); near(period.most, 1);
  assert.equal(carrier, null);
  // A body that sets out from both feet cannot be over the one that stays half way through the first swing.
  assert.equal(ends[0].over, undefined);
  // The other foot swings for the first 0.4 of its pass.
  near(ends[1]!.over?.share, 0.2);
  for (const placed of [ends[1]!.over, rests]) {
    assert.deepEqual(placed?.spread.distance, { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: 0.032 });
    // The weight goes from foot to foot, so nothing says where the hips are to the side.
    assert.equal(placed?.place?.x, undefined);
    assert.equal(shareOf(placed?.place?.y), -0.05, "the hips are as low as stated");
  }
  assert.deepEqual(ends.map(({ id, phase }) => [id, phase]), [["right", 0], ["left", 0.5]]);
  // Without an authored `limb`, no hard-coded knee angles are invented in motions.
  for (const { contacts, limb } of ends) {
    for (const [index, [from, to]] of ([[0.4, 0.9], [0.5, 1]] as const).entries()) { near(contacts[index]?.from, from); near(contacts[index]?.to, to); }
    assert.equal(limb, null);
  }
  // The hips begin to rest half a step before the end.
  assert.ok(arrives?.type === "instant" && arrives.id === "walks/end");
  near(arrives.offset, -0.25);
  // Of the foot that takes the last step but one the heel is down 0.1 s before the toes, and so of the last one.
  const stays = beside.filter(({ to }) => to === null).map(({ b, from }) => {
    assert.ok(from.type === "instant" && from.id === "walks/end");
    return [b.type === "body" ? b.frame : null, numberOf(from.offset ?? 0)] as const;
  });
  assert.deepEqual(stays.map(([part]) => part), ["rightHeel", "leftHeel", "rightToePads", "leftToePads"]);
  for (const [index, second] of [-0.6, -0.1, -0.5, 0].entries()) near(stays[index]![1], second);
  const withLimb = AutoMovieMotionWalk.evenSteps({ ...gait, limb: { stance: 5, swing: 30, ramp: 0.15 } });
  for (const { id, limb } of withLimb.ends) {
    assert.notEqual(limb, null);
    assert.equal(limb?.ramp, 0.15);
    assert.equal(limb?.body, "a");
    assert.deepEqual(limb?.keys[0]?.values, limb?.keys.at(-1)?.values);
    assert.equal(limb?.keys[1]?.values[0]?.of, `${id}LowerLeg`);
    assert.equal(limb?.keys[0]?.values[0]?.value, 5);
    assert.equal(limb?.keys[1]?.values[0]?.value, 30);
  }
  const kneeBases = (steps: typeof withLimb) => {
    const group = AutoMovieMotionPassage.steps({ ...steps, id: "walks", from: STAGE_START });
    return findStatement(group, "way/pass", "cycle").members.flatMap(({ statements }) =>
      statements.filter((one) => one.type === "base"));
  };
  assert.deepEqual(kneeBases(AutoMovieMotionWalk.evenSteps(gait)), []);
  const bases = kneeBases(withLimb);
  assert.deepEqual(bases.map(({ id }) => id), ["rightLimb", "leftLimb"]);
  for (const [i, base] of bases.entries()) {
    assert.equal(base.body, "a");
    assert.equal(base.ramp, 0.15);
    assert.deepEqual(base.keys.map(({ values }) => values), withLimb.ends[i]!.limb!.keys.map(({ values }) => values));
  }
  // At the begin and at the end each foot has its heel and its toes.
  assert.equal(beside.length, 8);
  assert.equal(beside.filter(({ to }) => to === null).length, 4);
  // The feet roll as `on` states, whatever the sign of the step.
  const backRolls = AutoMovieMotionWalk.evenSteps({ ...gait, step: -0.5 });
  assert.deepEqual(backRolls.ends[0].contacts.map(({ b }) => b), [onPart("a", "rightHeel"), onPart("a", "rightToePads")]);
  const backExplicit = AutoMovieMotionWalk.evenSteps({ ...gait, step: -0.5, on: AutoMovieMotionWalk.BACK });
  assert.deepEqual(backExplicit.ends[0].contacts.map(({ b }) => b), [onPart("a", "rightToePads"), onPart("a", "rightHeel")]);
});

const stillHeel = { part: "Heel", bears: "still" } as const;

test("stationary contacts remain beside the passes in the direct and composed walk", () => {
  for (const [on, part] of [[[stillHeel], null], ["Sole", "Sole"], [[stillHeel, { part: "ToePads" }], "ToePads"]] as const) {
    const gait = { ...EVEN, on, body: "a", by: "scene", step: 0.16, passes: 2, seconds: 0.5, shared: 0.22, lifts: 0.02,
      limb: { stance: 15, swing: 45, ramp: 0.1 } } as const;
    const written = AutoMovieMotionWalk.evenSteps({ ...gait, stood: STAGE_START, begins: "walks/begin", stops: "walks/end" });
    for (const end of written.ends) {
      assert.deepEqual(end.contacts.map(({ b }) => b), part === null ? [] : [onPart("a", end.id + part)]);
      assert.ok(end.limb && end.limb.keys.length === 4);
    }
    // Both count their places from the same stated stand.
    const act = assertCutDeclaration(AutoMovieMotionWalk.evenly, { ...gait, stood: STAGE_START, id: "walks", from: STAGE_START });
    assert.deepEqual(act, assertCutDeclaration(AutoMovieMotionPassage.steps, { ...written, id: "walks", from: STAGE_START }));
    const cycle = findStatement(act, "way/pass", "cycle");
    assert.deepEqual(cycle.members.map(({ statements }) => statements.filter(({ type }) => type === "relation").length),
      part === null ? [0, 0] : [1, 1]);
    const beside = written.beside.map(({ b }) => b);
    const names = on === "Sole" ? ["Sole"] : on.map(({ part }) => part);
    assert.deepEqual(beside, names.flatMap((name) => ["right", "left", "right", "left"].map((side) => onPart("a", side + name))));
    assert.equal(findStatement(act, "way/rests", "goal").aim.type, "frame");
    near(secondsOf(act)("end"), 2.85);
  }
});

test("stationary contacts let a sibling play across the unsupported part of a walk", () => {
  const walk = AutoMovieMotionWalk.evenly({
    ...EVEN, id: "walks", from: STAGE_START, on: [stillHeel],
    body: { id: "walker", names: { leftSole: "foot0", rightSole: "foot1", leftHeel: "foot0", rightHeel: "foot1" } },
    by: "scene", step: 0.16, passes: 1, seconds: 0.5, shared: 0.22, lifts: 0.02,
  });
  // In zero gravity an unheld marker reaches its target by its own initial
  // velocity. A pose wish alone supplies no thrust to a body at rest.
  const beside = placeBox({
    id: "marker", half: { x: 0.1, y: 0.1, z: 0.1 }, at: { x: 3, y: 1, z: 0 }, mass: 1,
    velocity: { x: 0, y: 0, z: 0.5 },
  });
  const moving = AutoMovieMotionPassage.course({
    id: "moves", from: STAGE_START, balanced: [], contacts: [],
    beats: [{ name: "there", arrives: 1, sets: "begin", turns: null, joints: [], named: [], free: [],
      root: { frame: onPart("marker"), in: { type: "world" }, place: { x: 3, y: 1, z: 0.5 }, spread: { distance: 0.001, angle: 0.5 } } }],
  });
  const { played, errors, warnings } = drawActs({
    seconds: 2, gravity: 0, bodies: [placeWalker({ id: "walker", legs: 2, height: 0.52, speed: 0, sole: { x: 0.03, z: 0.06 } }), beside],
    statements: [walk, moving],
  });
  const end = played.second("walks/end");
  assertNear(end, 1.85, "the last landing");
  const active = (second: number, side: "left" | "right") => Array.from(played.reader.read({ second, side }).relations,
    (index) => played.motion.relations[index]!.statement.path.at(-1)).sort();
  assert.deepEqual(active(end, "right"), ["beside2", "beside3"]);
  assert.deepEqual(active(end, "left"), ["beside2"]);
  assert.deepEqual(active(1, "right"), []);
  assert.deepEqual(active(0, "right"), ["beside0", "beside1"]);
  assertNear(played.frame("marker", null, 1).position.z, 0.5, "the sibling reaches its target");
  assertNear(played.frame("marker", null, 0).position.z, 0, "the sibling begins at its stated position");
  assertNear(played.frame("marker", null, 0.5).position.z, 0.25, "the sibling coasts during the pass");
  assert.deepEqual(errors, []);
  // Only the foot states friction. Each of the four stationary contacts
  // retains its own warning, in declaration order, with no phantom pass.
  assert.deepEqual(warnings.map(({ kind, segments }) => [kind, segments]), [1, 2, 3, 4].map((index) =>
    ["missing", ["statements", 2, "statements", 2, "statements", index, "friction"]]));
  warnings.forEach(({ reason }, index) => assert.ok(reason.includes(`"beside${index}"`), reason));
});

test("a long even walk states no more than a short one, and ends one step after its last foot has left", (): void => {
  const walks = (passes: number) => AutoMovieMotionWalk.evenly({ ...EVEN, shared: 0.22, id: "walks", from: STAGE_START, body: "a", by: "scene", step: 0.6, passes, seconds: 0.5, lifts: 0.05 });
  const [short, long] = [walks(1), walks(10)];
  const ids = (value: unknown): string[] => {
    if (value === null || typeof value !== "object") return [];
    return Object.entries(value).flatMap(([key, nested]) => key === "id" ? [String(nested)] : ids(nested));
  };
  assert.deepEqual(ids(long), ids(short));
  for (const [group, count] of [[short, 1], [long, 10]] as const) {
    const cycle = findStatement(group, "way/pass", "cycle");
    assert.deepEqual(cycle.until, { type: "passes", count });
    assert.deepEqual(cycle.members.map(({ statements, phase }) => [statements[0]?.id, phase]), [
      ["rightPassed", 0], ["leftPassed", 0.5],
    ]);
  }
  // The weight goes over the foot that stays for 0.35 s, and the last of twenty feet lands 21 steps later.
  near(secondsOf(short)("end"), 0.35 + 1.5);
  near(secondsOf(long)("end"), 0.35 + 10.5);
});

/** A walker with two legs and soles of 0.12 m that goes so many even steps of 0.16 m, one each half second. */
const evenSteps = (count: number, onStaging?: (stage: IAutoMovieStaging) => void) => playActs({
  ...stepsEvenly(count), ...(onStaging && { onStaging }),
}, ({ motion, report, reader, pose }) => {
  // A missed relation can peak between the landing and the nearest
  // correction knot. Keep both active sets and the actual sole positions.
  const first = report.statements.flatMap(({ statement, answers }) =>
    answers.flatMap((answer) => answer.outcome.type !== "met" && answer.worst !== null
      ? [{ statement, answer }] : []))
    .sort((a, b) => a.answer.interval.start - b.answer.interval.start)[0];
  if (!first) return JSON.stringify({ steps: count });
  const { interval, worst } = first.answer;
  const sample = (second: number) => (["left", "right"] as const).map((side) => {
    const at = reader.read({ second, side, rates: true });
    const frame = pose("walker", at);
    return {
      second, side, trunk: frame(null).position,
      feet: ["foot0", "foot1"].map((name) => frame(name).position),
      holds: Array.from(at.relations, (index) => motion.relations[index]!.statement.path),
    };
  });
  return JSON.stringify({ first, samples: [...new Set([interval.start, worst!, interval.end])].flatMap(sample) });
});
function stepsEvenly(count: number, strides = [0.16], form: "evenly" | "evenSteps" = "evenly", cut?: number): Parameters<typeof playActs>[0] {
  const bodies = strides.map((_, i) => placeWalker({
    id: i === 0 ? "walker" : "walker" + i, x: 1.5 * i, legs: 2, height: 0.52, speed: 0,
    // The first push is behind the middle of both feet. A point does not reach it.
    sole: { x: 0.03, z: 0.06 },
  }));
  const statements = bodies.map(({ id: body }, i) => {
    const id = i === 0 ? "walks" : "walks" + i;
    const gait = {
      ...EVEN, shared: 0.22, body: { id: body, names: { leftSole: "foot0", rightSole: "foot1" } },
      by: "scene", step: strides[i]!, passes: count / 2, seconds: 0.5, on: "Sole", lifts: 0.02,
    } as const;
    const start = { id, from: STAGE_START, ...(cut === undefined ? {} : { until: { type: "instant" as const, id: "cut" } }) };
    if (form === "evenly") return AutoMovieMotionWalk.evenly({ ...gait, ...start });
    const steps = AutoMovieMotionWalk.evenSteps({ ...gait, stood: STAGE_START, begins: id + "/begin", stops: id + "/end" });
    return AutoMovieMotionPassage.steps({ ...steps, ...start });
  });
  const stage = { bodies: [GROUND, ...bodies], statements };
  return cut === undefined ? stage : {
    ...stage, seconds: 1.5, statements: [{ type: "instant", id: "cut", at: { type: "second", second: cut } }, ...statements],
  };
}

test("a cut before the first passing foot releases only the bearing sole and keeps the landing clock", () => {
  const body = placeWalker({ id: "walker", legs: 2, height: 0.52, speed: 0, sole: { x: 0.03, z: 0.06 } });
  const props = {
    id: "walks", from: STAGE_START,
    body: { id: "walker", names: { leftSole: "foot0", rightSole: "foot1" } },
    by: "scene", on: "Sole", arms: null, lifts: 0.07, loads: 0.4, shared: 0.25, seconds: 0.6,
    ...inTurn([{ side: "left", z: 0.12 }, { side: "right", z: 0.12 }]),
  } as const;
  const course = AutoMovieMotionWalk.walk({ ...props, until: { type: "instant", id: "cut" } });
  const played = playInterrupted(course, [body], "walker", "foot0", 0.55, ["touch1"]);
  assertNear(played.second("walks/off1"), 0.4, "departure");
  assertNear(played.second("walks/land1"), 0.85, "planned landing");
  assertNear(played.second("walks/end"), 1.45, "second step remains on the clock");
  assert.ok(played.frame("walker", "foot0", 0.55, "left").position.y > 0.001);
  const whole = playActs({ bodies: [body], statements: [AutoMovieMotionWalk.walk(props)] });
  assertCutParity(whole, played, "walks", 0.55);
  assertRelationChange(whole, whole.second("walks/land1"), ["walks/way/touch1"], ["walks/way/touch1", "walks/way/touch2"]);
  assertRelationChange(whole, whole.second("walks/off2"), ["walks/way/touch1", "walks/way/touch2"], ["walks/way/touch2"]);
});

test("evenly and an evenSteps passage keep the same moving foot at a cut", () => {
  // The right foot first leaves at 0.35 s and lands at 0.74 s.
  const cut = 0.55;
  const even = playActs(stepsEvenly(2, [0.16], "evenly", cut));
  const passage = playActs(stepsEvenly(2, [0.16], "evenSteps", cut));
  assertJoined.replay(even, passage);
  for (const played of [even, passage]) {
    assertMovingCut(played, "walker", "foot1", cut);
    const stays = ["walks/way/beside1"];
    const first = played.motion.relations.find(({ statement }) => statement.path.join("/") === "walks/way/beside0");
    assert.ok(first);
    assertNear(first.interval.end, 0.35, "the right foot leaves before cancellation");
    assertRelationChange(played, first.interval.end, ["walks/way/beside0", ...stays], stays);
    assertRelationChange(played, cut, stays, []);
    assertCutParity.release(played, cut);
    const borders = played.motion.instants.filter(({ statement }) => statement.path.at(-1) === "rightPassed");
    assert.equal(borders.length, 1);
    const border = borders[0]!;
    assert.deepEqual(border.statement.passes, [0]);
    assert.ok(border.second !== null);
    assertNear(border.second, 1.35, "the first right pass keeps its clock after cancellation");
    assertJoined(played, "walker", [null, "foot0", "foot1"], [border]);
    const swing = played.frame("walker", "foot1", cut, "left").position;
    assert.ok(swing.y > 0.001 && swing.z > 0.001 && swing.z < 0.16);
    assertNear(distanceOf(played.frame("walker", "foot0", cut, "left").position, played.frame("walker", "foot0", 0).position), 0, "left foot supports until cut");
  }
});

test.each([1, 2])("editing the last of %i walkers preserves earlier steps and all retained seeks", (count) => {
  const strides = Array<number>(count).fill(0.16);
  const edit = [...strides];
  edit[count - 1] = 0.135;
  const original = stepsEvenly(2, strides);
  const changed = stepsEvenly(2, edit);
  const work = new Map<string, number>();
  const session = new AutoMovieCompiler({ observe({ type, name }) {
    if (type === "execute") work.set(name, (work.get(name) ?? 0) + 1);
  } });
  const calls = (kind: string) => work.get("stagingCompilation." + kind) ?? 0;
  const read = (owner: AutoMovieCompiler, input: typeof original) => {
    const { played, errors, warnings } = drawActs({ ...input, compiler: owner });
    const { motion, report } = played;
    const { end } = motion.interval;
    const times = [...new Set([0, end / 4, end / 2, 3 * end / 4, end,
      ...motion.instants.flatMap(({ second }) => second === null ? [] : [second]),
    ])].sort((a, b) => a - b);
    const requests = times.flatMap((second) => (["left", "right"] as const).map((side) => ({ second, side, rates: true })));
    const reader = played.reader;
    const sample = (at: typeof requests[number]) => {
      assert.equal(played.reader, reader, "every seek uses the prepared reader");
      return reader.read(at);
    };
    const beforeReads = owner === session ? new Map(work) : undefined;
    const late = sample(requests.at(-1)!);
    const forward = requests.map(sample);
    assert.deepEqual(late, forward.at(-1));
    const reverse = [...requests.keys()].reverse();
    // Read every instant out of order and twice backwards, also after an edit.
    const seek = () => {
      const before = owner === session ? new Map(work) : undefined;
      const split = reverse.filter((i) => i % 2 === 0).concat(reverse.filter((i) => i % 2 === 1));
      for (const i of [...split, ...reverse, ...reverse])
        assert.deepEqual(sample(requests[i]!), forward[i]);
      if (before) assert.deepEqual(work, before);
    };
    seek();
    if (beforeReads) assert.deepEqual(work, beforeReads);
    const distances = input.bodies.slice(1).map(({ id }) =>
      played.frame(id, "foot0", end).position.z - played.frame(id, "foot0", 0).position.z);
    return { seek, reader, distances, answer: { errors, warnings, report, instants: motion.instants,
      events: motion.events, relations: motion.relations, digest: motion.digest, forward } };
  };
  try {
    assert.equal(work.size, 0);
    const first = read(session, original);
    assert.equal(calls("played"), 1);
    assert.deepEqual(first.answer.errors, []);
    const prepared = new Map(work);
    assert.deepEqual(read(session, original).answer, first.answer);
    assert.deepEqual(work, prepared);
    const edited = read(session, changed);
    assert.ok(calls("played") > prepared.get("stagingCompilation.played")!, "editing a stride must invalidate the solve");
    assert.deepEqual(edited.answer.errors, []);
    assert.notEqual(edited.answer.digest, first.answer.digest);
    for (const [i, stride] of edit.entries()) {
      assertNear(first.distances[i]!, 2 * strides[i]!, "original landing");
      assertNear(edited.distances[i]!, 2 * stride, "edited landing");
    }
    assert.equal(calls("played"), 2);
    first.seek();
    assert.deepEqual(read(session, original).answer, first.answer);
    assert.ok(calls("played") <= 3); // At most one solve per changed declaration.
    assert.equal(calls("loadReader"), 0);
    const plain = new AutoMovieCompiler();
    try {
      assert.deepEqual(stepsEvenly(2, strides), original);
      const independent = read(plain, original);
      assert.notEqual(independent.reader, first.reader);
      assert.deepEqual(independent.answer, first.answer);
      assert.deepEqual(read(plain, changed).answer, edited.answer);
    } finally {
      plain.close();
    }
  } finally {
    session.close();
  }
});

function checkWalkReads(played: ReturnType<typeof playActs>, staging: IAutoMovieStaging, steps: number): void {
  const session = compiler().staging;
  assert.equal(executions.get("stagingCompilation.loadReader") ?? 0, 0);
  stageWork.current()?.mark("prepare loads");
  const reader = session.prepareLoads({ staging });
  assert.ok(reader.success);
  const landings = played.motion.relations.filter(({ statement }) => statement.path.includes("pass"));
  assert.equal(landings.length, steps);
  const work = () => ["played", "report", "loadReader", "motionResult"].map(
    (name) => executions.get("stagingCompilation." + name) ?? 0,
  );
  const counts: number[][] = [];
  for (const side of ["left", "right"] as const) {
    for (let i = 0; i < 6; ++i) {
      const { interval } = landings[i % steps]!;
      const request = i % 3 === 0 ? { staging } : { staging, demand: { report: i % 3 === 1 } };
      const motion = session.motion(request);
      assert.ok(motion.success);
      assert.deepEqual(motion.value, played.motion);
      const at = { second: interval.start, side };
      stageWork.current()?.mark("loads", { i, ...at });
      const direct = session.loads({ ...request, ...at });
      assert.ok(direct.success);
      stageWork.current()?.mark("read loads", { i, ...at });
      assert.deepEqual(direct.value, reader.value.read(at));
      stageWork.current()?.mark("assertions");
      assert.deepEqual(direct.warnings, reader.warnings);
    }
    const result = session.report({ staging });
    assert.ok(result.success);
    assert.deepEqual(result.value, played.report);
    counts.push(work());
  }
  assert.deepEqual(counts, [[1, 1, 1, 1], [1, 1, 1, 1]]);
}

test("both feet stand before the first even step and after the last one", (): void => {
  executions.clear();
  let staging: IAutoMovieStaging | undefined;
  const played = evenSteps(2, (stage) => {
    staging = stage;
  });
  assert.ok(staging);
  const { frame, second, motion, report } = played;
  const end: number = second("walks/end");
  const landing = motion.relations.filter(({ statement }) => statement.path.includes("pass"))
    .sort((a, b) => a.interval.start - b.interval.start)[0]!;
  const stood = frame("walker", "foot0", 0).position;
  for (const side of ["left", "right"] as const)
    assertNear(distanceOf(frame("walker", "foot0", landing.interval.start, side).position, stood),
      0, `the planted sole stays put at the other foot's first landing on the ${side}`);
  const stands = () => motion.relations.map(({ statement, interval }) => ({
    at: statement.path.join("/"), interval, told: report.statements.filter((one) => one.statement.path.join("/") === statement.path.join("/")).map(({ answers }) => answers),
  }));
  for (const [foot, goes] of [["foot1", 0.16], ["foot0", 0.32]] as const) {
    const stood = frame("walker", foot, 0).position;
    const places = () => [0.9, 1, 1.1, 1.25, end].map((at) => ({ at, trunk: frame("walker", null, at).position, [foot]: frame("walker", foot, at).position }));
    assertNear(distanceOf(frame("walker", foot, 0.04).position, stood), 0, `${foot} before it leaves`);
    try {
      assertNear(distanceOf(frame("walker", foot, end).position, { ...stood, z: stood.z + goes }), 0, `${foot} at the end`);
    } catch (error) {
      assert.fail(`${String(error)} ${JSON.stringify({ stood, places: places(), stands: stands() })}`);
    }
  }
  checkWalkReads(played, staging, 2);
});

describe("six even steps", () => {
  let six: ReturnType<typeof playActs>;
  let staging: IAutoMovieStaging;
  beforeAll(() => {
    executions.clear();
    six = evenSteps(6, (stage) => {
      staging = stage;
    });
  });

  test("motion, reports and loads share one walk across both sides of every landing", () => {
    checkWalkReads(six, staging, 6);
  });

  test("evenSteps in a passage keeps the same encounters and motion as evenly on every pass", () => {
    const passage = playActs(stepsEvenly(6, [0.16], "evenSteps"));
    assertJoined.replay(six, passage);
  });

  test("foot number n of even steps stands n steps ahead in every pass", (): void => {
    const { motion, frame } = six;
    for (const [side, phase] of [["right", 0], ["left", 0.5]] as const) {
      const borders = motion.instants.filter(({ statement }) => statement.path.at(-1) === `${side}Passed`);
      assert.equal(borders.length, 3);
      for (const [pass, border] of borders.entries()) {
        assert.deepEqual(border.statement.passes, [pass]);
        assertNear(border.second!, EVEN.loads + pass + phase + 1, `${side} pass ${pass}`);
      }
      assertJoined(six, "walker", [null, "foot0", "foot1"], borders);
    }
    const stands = motion.relations.filter(({ statement }) => statement.path.includes("pass"))
      .map(({ statement, interval }) => ({ foot: statement.path.at(-1)!.startsWith("left") ? "foot0" : "foot1", middle: (interval.start + interval.end) / 2 }))
      .sort((a, b) => a.middle - b.middle);
    assert.equal(stands.length, 6);
    for (const [index, { foot, middle }] of stands.entries())
      assertNear(frame("walker", foot, middle).position.z - frame("walker", foot, 0).position.z, (index + 1) * 0.16, `the way of foot ${index + 1}`, 0.002);
  });

  test("the hips go over the foot that stands, to its side, half way through each swing", (): void => {
    const { frame } = six;
    // Foot number n swings from n - 1 steps after the begin on, for 0.8 steps, and foot number n - 1 bears.
    for (const step of [2, 3, 4, 5, 6]) {
      const [stands, second] = [step % 2 === 0 ? "foot1" : "foot0", EVEN.loads + 0.5 * (step - 0.61)];
      const [hips, foot] = [frame("walker", null, second).position, frame("walker", stands, second).position];
      assertNear(hips.z, foot.z, `the hips along the way in step ${step}`, 0.02);
      assert.ok(hips.x * foot.x > 0, `the hips lean to the side of ${stands} in step ${step}: ${hips.x} beside ${foot.x}`);
    }
  });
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

test("the walk swings both palms and releases them to hang on the final landing without joint bases", (): void => {
  const group = declaredWalk({});
  const { frames, at } = courseGoals(group, "a");
  const palms = (beat: string) => frames(beat).flatMap(({ frame }) =>
    frame.type === "body" && frame.frame?.endsWith("Palm") ? [frame.frame] : []);
  const last = "land" + walk.steps.length;
  assert.deepEqual(palms("land1"), ["leftPalm", "rightPalm"]);
  assert.deepEqual(palms(last), []);
  const way = findStatement(group, "way", "group");
  assert.deepEqual(way.statements.filter((one) => one.type === "base"), []);
  const bends = at(last).flatMap(({ aim }) =>
    aim.type === "measure" && aim.measure.type === "coordinate" ? [aim.measure.coordinate.of] : []);
  assert.ok(bends.length >= 8);
  for (const arm of ["leftUpperArm", "leftLowerArm", "rightUpperArm", "rightLowerArm"])
    assert.ok(bends.includes(arm));
});

/** The share of a leg that a length of a walk states. */
const shareOf = (length: unknown): unknown => {
  assert.ok(typeof length === "object" && length !== null && "share" in length);
  return length.share;
};

test("the hands swing about the stated middle, as far back as ahead and with no stand, bob or offset where none is stated", (): void => {
  const handsOf = (arms: AutoMovieMotionWalk.ISwing): Readonly<Record<string, number>> => {
    const group = declaredWalk({ ...inTurn([{ side: "left", z: 0.5 }, { side: "right", z: 0.5 }]), arms });
    const { frame } = courseGoals(group, "a");
    return Object.fromEntries(["leftPalm", "rightPalm"].map((part) => {
      const z = frame("land1", part).hold?.z;
      assert.ok(z?.type === "held");
      return [part, numberOf(shareOf(z.value))];
    }));
  };
  const plain = handsOf({ swings: 0.25, out: 0.4 });
  near(plain.leftPalm, -0.25); near(plain.rightPalm, 0.25);
  const stated = handsOf({ swings: 0.25, out: 0.4, ahead: 0.1, back: 0.6 });
  near(stated.leftPalm, -0.05); near(stated.rightPalm, 0.35);
  const { still: _still, ...unstood } = DEFAULTS;
  const group = AutoMovieMotionWalk.walk({ ...unstood, id: "walks", from: STAGE_START, steps: walk.steps, opening: walk.opening, by: "leg", seconds: 0.6, body: "a", lowers: -0.03 });
  assert.equal(readSupports(group, "a").beats[1], "off1");
  const height = courseGoals(group, "a").frame("mid2").hold?.y;
  assert.ok(height?.type === "held");
  near(shareOf(height.value), -0.03);
});

test("a walk goes by its stated waits, beside the leg that stands, highest over it, with what it carries over the feet", (): void => {
  const group = declaredWalk({
    ...inTurn([{ side: "left", z: 0.5, slope: 5, waits: 0.1 }, { side: "right", z: 1, slope: 5 }, { side: "left", z: 1 }]),
    toes: 8, passes: 0.04, lowers: -0.02, bobs: 0.03, leans: 0.05, carries: ["bag"],
  });
  const { beats, delay, way } = readSupports(group, "a");
  assert.deepEqual(beats, ["begin", "still", "off1", "mid1", "land1", "off2", "mid2", "land2", "off3", "mid3", "land3", "end"]);
  near(delay("off1"), 0.45);
  const balanced = way.statements.flatMap((one) =>
    one.type === "goal" && one.aim.type === "measure" && one.aim.measure.type === "support" ? [one.aim.measure.bodies] : []);
  assert.deepEqual(balanced, [["a", "bag"], ["a", "bag"]]);
  const { frame } = courseGoals(group, "a");
  const share = (name: string, axis: "x" | "y" | "z", part?: string): number => {
    const hold = frame(name, part).hold?.[axis];
    assert.ok(hold?.type === "held");
    return numberOf(shareOf(hold.value));
  };
  assert.deepEqual([share("mid1", "x", "leftSole"), share("mid2", "x", "rightSole"), share("mid3", "x", "leftSole")], [0.04, -0.04, 0.04]);
  near(share("mid2", "y"), 0.01);
  near(share("land2", "y"), -0.02);
  assert.equal(share("mid2", "z", "chest"), 0.05);
  // The toe turn is inside the slope offset, so the slope follows the new forward axis.
  const turnsOf = (from: string, part: string) => {
    const contact = way.statements.find((one) => one.type === "relation" && beatName(one.during.from) === from &&
      one.b.type === "offset" && one.b.from.type === "body" && one.b.from.frame === part);
    assert.ok(contact?.type === "relation" && contact.a.type === "carried");
    const { to } = contact.a;
    assert.ok(to.type === "offset");
    const turns = [...(to.from.type === "offset" ? to.from.by.rotation.turns ?? [] : []), ...(to.by.rotation.turns ?? [])];
    return turns.map(({ axis, degrees }) => [axis, numberOf(degrees)]);
  };
  assert.deepEqual(turnsOf("land1", "leftHeel"), [["y", 8], ["x", -5]]);
  assert.deepEqual(turnsOf("land2", "rightHeel"), [["y", -8], ["x", -5]]);
  assert.deepEqual(turnsOf("land3", "leftHeel"), [["y", 8]], "the last step has no slope");
});

describe("walking from a stated pose", () => {
  const body = placeStrider("a");
  let rest: ReturnType<typeof playActs>;
  beforeAll(() => {
    rest = playActs({ seconds: 0.1, gravity: 0, bodies: [body], statements: [] });
  });

  test("a walker climbs a slope with a bag and keeps moving through each landing", (): void => {
    const palm = rest.frame("a", "rightPalm", 0).position;
    const bag = placeBox({ id: "bag", half: { x: 0.05, y: 0.08, z: 0.05 }, mass: 1, at: { ...palm, y: palm.y - 0.08 } });
    const played = playActs({
      bodies: [GROUND, body, bag],
      statements: [
        AutoMovieMotionContact.hold({
          id: "holdsBag", from: STAGE_START, a: onPart("a", "rightPalm"), b: onPart("bag", "top"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, lasts: null, stance: UNSTATED,
        }),
        AutoMovieMotionWalk.walk({
          id: "walks", from: STAGE_START, body: "a", by: "leg", seconds: 0.6, ...DEFAULTS,
          ...inTurn([
            { side: "left", z: 0.5, slope: 5, waits: 0.1 },
            { side: "right", z: 1.0, slope: 5 },
            { side: "left", z: 1.0 },
          ]),
          toes: 8, passes: 0.04, lowers: -0.02, bobs: 0.03, sinks: 0.02, leans: 0.05,
          arms: { swings: 0.22, out: 0.41, ahead: 0.07, back: 0.8 }, carries: ["bag"],
        }),
      ],
    });
    const order = ["still", "off1", "mid1", "land1", "off2", "mid2", "land2", "off3", "mid3", "land3", "end"] as const;
    for (let i = 1; i < order.length; i++) {
      assert.ok(played.second(`walks/${order[i]}`) >= played.second(`walks/${order[i - 1]}`), `${order[i]} follows ${order[i - 1]}`);
    }
    assertNear(played.second("walks/off1") - played.second("walks/still"), 0.45, "the wait precedes loading", 0.001);
    const land3: number = played.second("walks/land3");
    assertCourseJoins(played, "a", [null, "leftSole", "rightSole", "rightPalm"], order.map((name) => `walks/${name}`));
    assertCourseJoins(played, "bag", ["middle"], order.map((name) => `walks/${name}`));
    for (const [index, side] of ["left", "right", "left"].entries()) {
      assertSupportRate(played, "a", side + "ToePads", "walks/off" + (index + 1), "leaves");
      assertSupportRate(played, "a", side + "Heel", "walks/land" + (index + 1), "lands");
    }
    assert.ok(played.frame("a", null, land3).position.z > 0.6, "walk advances body forward");
    assert.ok(played.frame("bag", "middle", land3).position.z > 0.5, "carried bag travels with walker");
    const join: number = played.second("walks/land1");
    assertNear(distanceOf(played.frame("a", null, join, "left").position, played.frame("a", null, join).position), 0, "walk join continuity", 0.005);
  });

  test("the pace of a walk comes from the manner of whoever walks", (): void => {
    const seconds = { type: "table", by: "haste", rows: [{ at: 0, value: 0.8 }, { at: 1, value: 0.6 }] } as const;
    const landings = [0, 1].map((haste) => {
      const { played } = drawActs({
        bodies: [GROUND, body],
        statements: [
          AutoMovieMotionWalk.walk({ id: "walks", from: STAGE_START, body: "a", by: "leg", seconds, ...DEFAULTS, ...inTurn([{ side: "left", z: 0.4 }, { side: "right", z: 0.4 }]) }),
          AutoMovieMotionVariation.manner({ id: "haste", body: "a", during: during(STAGE_START, null), of: ["walks"], values: [{ name: "haste", value: haste }] }),
        ],
      });
      return ["off1", "land1", "off2", "land2"].map((name) => played.second(`walks/${name}`));
    });
    // Both stand for 0.3 s and load for 0.35 s. A foot then swings for 0.78 of a step, and both bear for 0.22 of it.
    for (const [index, step] of [0.8, 0.6].entries())
      for (const [at, second] of [0.65, 0.65 + 0.78 * step, 0.65 + step, 0.65 + 1.78 * step].entries())
        assertNear(landings[index]![at]!, second, `moment ${at} of a step of ${step} s`);
  });

  test("a walk from its stated rests reaches the marks and keeps both feet on them", (): void => {
    const leftStart = rest.frame("a", "leftSole", 0).position;
    const rightStart = rest.frame("a", "rightSole", 0).position;
    const played = playActs({
      bodies: [GROUND, body],
      statements: [AutoMovieMotionWalk.onMarks({
        id: "marks", from: STAGE_START, body: "a", seconds: 0.6, shared: 0.25, loads: 0.3,
        ground: onPart("ground", "top"),
        rests: { left: worldAt({ ...leftStart, y: 0 }), right: worldAt({ ...rightStart, y: 0 }) },
        opening: { left: "off1", right: "off2" },
        marks: [
          { side: "left", until: null, to: worldAt({ x: leftStart.x, y: 0, z: leftStart.z + 0.4 }), waits: 0.2, lift: 0.06, leans: 0.55 },
          { side: "right", until: null, to: worldAt({ x: rightStart.x, y: 0, z: rightStart.z + 0.4 }), lift: 0.06, leans: 0.5 },
        ],
      })],
    });
    for (const [a, b] of [["off1", "mid1"], ["mid1", "land1"], ["land1", "off2"], ["off2", "mid2"], ["mid2", "land2"]] as const) {
      assert.ok(played.second(`marks/${b}`) > played.second(`marks/${a}`), `${b} follows ${a}`);
    }
    assertNear(played.second("marks/off1") - played.second("marks/begin"), 0.2, "the first mark states its wait", 0.001);
    const land1: number = played.second("marks/land1");
    assertCourseJoins(played, "a", [null, "leftSole", "rightSole"],
      ["off1", "mid1", "land1", "off2", "mid2", "land2", "end"].map((name) => "marks/" + name));
    assertNear(distanceOf(played.frame("a", "leftSole", land1).position, { x: leftStart.x, y: 0, z: leftStart.z + 0.4 }), 0, "left foot lands on mark", 0.02);
    assertNear(distanceOf(played.frame("a", null, land1, "left").position, played.frame("a", null, land1).position), 0, "onMarks join continuity", 0.005);

    for (const [site, start] of [["leftSole", leftStart], ["rightSole", rightStart]] as const) {
      const goal = { ...start, y: 0, z: start.z + 0.4 };
      for (const at of ["marks/land2", "marks/end"])
        assertNear(distanceOf(played.frame("a", site, played.second(at)).position, goal), 0, `${site} at ${at}`, 0.02);
    }
  });

  test("cancelling a swing keeps the outgoing pose and velocity at the cut", () => {
    const leftStart = rest.frame("a", "leftSole", 0).position;
    const rightStart = rest.frame("a", "rightSole", 0).position;
    const crossing = (advance: number, cancelled: boolean) => playActs({
      seconds: 1.5, bodies: [GROUND, body],
      statements: [AutoMovieMotionWalk.onMarks({
        id: "cut", from: STAGE_START, ...(cancelled ? { until: { ...STAGE_START, offset: 0.4 } } : {}),
        body: "a", seconds: 0.6, shared: 0.25, loads: 0.3,
        opening: { left: "off1", right: "off2" },
        marks: [
          { side: "left", until: null, to: worldAt({ x: leftStart.x, y: 0, z: leftStart.z + 0.4 }), lift: 0.06, leans: 0.5 },
          { side: "right", until: null, to: worldAt({ x: rightStart.x, y: 0, z: rightStart.z + advance }), lift: 0.06, leans: 0.5 },
        ],
      })],
    });
    const cut = crossing(0.8, true);
    assertRelationChange(cut, 0.4, ["cut/way/touch1"], []);
    assert.deepEqual(cut.motion.relations.map(({ statement }) => statement.path.join("/")), ["cut/way/touch0", "cut/way/touch1"]);
    assertNear(cut.motion.relations[0]!.interval.end, cut.second("cut/off1"), "first foot leaves before cancellation");
    assertNear(cut.motion.relations[1]!.interval.end, 0.4, "last contact ends at cancellation");
    for (const site of ["leftSole", "rightSole"])
      assertNear(distanceOf(cut.frame("a", site, 0.4, "left").position, cut.frame("a", site, 0.4).position), 0, `${site} at cancellation`);
    const walker = cut.motion.bodies.findIndex(({ id }) => id === "a");
    const speeds = (side: "left" | "right") => {
      const sample = cut.reader.read({ second: 0.4, side, rates: true }).bodies[walker];
      assert.ok(sample?.type === "present" && sample.rates && sample.velocities);
      return [...sample.velocities, ...sample.rates];
    };
    const before = speeds("left");
    const after = speeds("right");
    assert.ok(before.some((speed) => Math.abs(speed) > 1e-8), "the swing was moving");
    before.forEach((speed, i) => assertNear(after[i]!, speed, `velocity ${i} at the cut`, 1e-8));
    // Both feet are free after the cut. Momentum can still carry them forward,
    // but redirecting a step that never starts must change neither pose nor speed.
    const redirected = crossing(-0.8, true);
    assertRelationChange(redirected, 0.4, ["cut/way/touch1"], []);
    assert.deepEqual(redirected.motion.events, cut.motion.events, "the cancelled target changes no events");
    for (const second of [0.4, 0.9, 1.3, 1.5]) {
      const request = { second, side: "right", rates: true } as const;
      const sample = cut.reader.read(request).bodies[walker];
      assert.ok(sample?.type === "present" && sample.rates && sample.velocities);
      assert.deepEqual(sample, redirected.reader.read(request).bodies[walker], `cancelled right step affects the walker at ${second} s`);
    }
    const whole = crossing(0.8, false);
    assertCutParity(whole, cut, "cut", 0.4);
    assertCutParity(whole, redirected, "cut", 0.4);
    const right = "cut/way/touch1", landed = "cut/way/touch2";
    assertRelationChange(whole, 0.4, [right], [right]);
    assertRelationChange(whole, whole.second("cut/land1"), [right], [right, landed]);
    assertRelationChange(whole, whole.second("cut/off2"), [right, landed], [landed]);
    assertRelationChange(whole, whole.second("cut/land2"), [landed], [landed, "cut/way/touch3"]);
    assertCourseJoins(whole, "a", [null, "leftSole", "rightSole"],
      ["off1", "mid1", "land1", "off2", "mid2", "land2", "end"].map((name) => "cut/" + name));
    assertNear(whole.frame("a", "rightSole", whole.second("cut/land2")).position.z, rightStart.z + 0.8,
      "the second mark takes effect only without cancellation", 0.001);
  });
});

test("an absent support on one side does not pin that foot to the world before the first mark", (): void => {
  const { played, errors } = drawActs({
    seconds: 1,
    bodies: [GROUND, placeWalker({ id: "carrier", legs: 2, height: 0.52, speed: 0 })],
    statements: [AutoMovieMotionWalk.onMarks({
      id: "crossing", from: STAGE_START, body: { id: "carrier", names: { leftSole: "foot0", rightSole: "foot1" } },
      seconds: 0.6, shared: 0.25, loads: 0.3, rests: { left: onPart("absentPlatform", "top") },
      opening: { left: "off1", right: null },
      marks: [{ side: "left", until: null, to: worldAt({ x: 0.1, y: 0, z: 0.1 }), lift: 0.04, leans: 0.5 }],
    })],
  });
  const contacts = played.motion.relations.map(({ statement }) => statement.path.join("/"));
  assert.deepEqual(contacts, ["crossing/way/touch1", "crossing/way/touch2"]);
  assert.ok(errors.some(({ reason }) => reason.includes("absentPlatform")), JSON.stringify(errors));
});

test.each([8, 16])("Expose prior landing and departure dependencies across stepping declarations (%i steps)", (count) => {
  for (const body of ["a", "b"]) for (const first of ["left", "right"] as const) {
    const other = first === "left" ? "right" : "left";
    const target = (i: number, height = 0) => worldAt({ x: body === "a" ? 0 : 2, y: height, z: i / 10 });
    for (const adjacent of [false, true]) for (const height of [0, 0.1, 0]) {
      // Only the second mark can belong to the other foot. It then stays there.
      const leaves = (i: number): string | null =>
        i === count - 1 || (!adjacent && i === 1) ? null : i === 0 && !adjacent ? "off3" : "off" + (i + 2);
      const marks = [
        { side: first, until: leaves(0), lift: 0.1, leans: 0.5, to: target(0, height) },
        ...Array.from({ length: count - 1 }, (_, i) => ({
          side: i === 0 && !adjacent ? other : first, until: leaves(i + 1), lift: 0.1, leans: 0.5, to: target(i + 1),
        })),
      ] as const;
      const group = AutoMovieMotionWalk.onMarks({
        id: "across", body, from: STAGE_START, marks, opening: openingOf(first, "off1", adjacent ? null : "off2"),
        seconds: 0.6, shared: 0.25, loads: 0.3,
      });
      for (const [i, mark] of marks.entries()) {
        const relation = findStatement(group, `way/touch${i + 2}`, "relation");
        assert.deepEqual(relation.a, { ...target(i, i === 0 ? height : 0), shared: `@Passage/mark${i}` });
        assert.deepEqual(relation.b, facing(onPart(body, mark.side + "Sole")));
        assert.deepEqual(relation.during.from, { type: "instant", id: `@Passage/land${i + 1}` });
        const departure = leaves(i);
        assert.deepEqual(relation.during.to, departure === null ? null : { type: "instant", id: "@Passage/" + departure });
      }
    }
  }
});

test.each([8, 16])("two walking declarations each read %i step sides once, including repeated steps and a cut", (count) => {
  const until = { ...STAGE_START, offset: 0.4 };
  const start = { id: "cross", body: "a", from: STAGE_START, until };
  let reads = 0;
  let change = false;
  const step = (i: number) => ({
    get side() {
      ++reads;
      return i === 1 && change ? "right" as const : "left" as const;
    },
    get until() {
      return i === count - 1 || (change && i === 1) ? null : change && i === 0 ? "off3" : "off" + (i + 2);
    },
    lift: 0.06, leans: 0.5, z: i / 10, to: worldAt({ x: 0.1, y: 0, z: i / 10 }),
  });
  const marks = [step(0), ...Array.from({ length: count - 1 }, (_, i) => step(i + 1))] as const;
  for (change of [false, true, false]) {
    reads = 0;
    const opening = { left: "off1", right: change ? "off2" : null };
    const marked = AutoMovieMotionWalk.onMarks({ ...start, marks, opening, seconds: 0.6, shared: 0.25, loads: 0.3 });
    const markedReads = reads;
    const walked = AutoMovieMotionWalk.walk({ ...walk, ...start, steps: marks, opening });
    assert.deepEqual([markedReads, reads - markedReads], [count, count]);
    for (const group of [marked, walked]) {
      const cut = findStatement(group, "way", "group").until;
      assert.ok(cut?.type === "instant" && cut.offset === 0.4);
    }
    const first = findStatement(marked, "way/touch2", "relation");
    assert.deepEqual(first.a, { ...marks[0].to, shared: "@Passage/mark0" });
    assert.deepEqual(first.during.to, { type: "instant", id: change ? "@Passage/off3" : "@Passage/off2" });
  }
});

test("each marked landing leans from the current opposite support while the swing remains centred", () => {
  const rests = { left: onPart("ferry", "left"), right: onPart("ferry", "right") };
  const firstMark = onPart("pier", "near"), far = onPart("pier", "far");
  /** A sole that has not stepped keeps the place on its support that it had as the act began. */
  const stoodOn = (side: "left" | "right") => {
    const begin = { type: "instant" as const, id: "@Passage/begin" };
    return { type: "carried", frame: facing(held(onPart("a", side + "Sole"), begin)), from: held(rests[side], begin), to: rests[side] };
  };
  const land = (leans: number) => {
    const group = AutoMovieMotionWalk.onMarks({
      id: "cross", from: STAGE_START, body: "a", loads: 0.4, seconds: 0.5, shared: 0.25, rests, opening: { left: "off2", right: "off1" },
      marks: [{ side: "right", until: null, to: firstMark, lift: 0.06, leans }, { side: "left", until: null, to: far, lift: 0.08, leans: 0.625 }],
    });
    const { frame } = courseGoals(group, "a");
    for (const [aim, start, end, share] of [
      [frame("mid1", "rightSole"), stoodOn("right"), firstMark, 0.5],
      [frame("land1"), stoodOn("left"), firstMark, leans],
      [frame("mid2", "leftSole"), stoodOn("left"), far, 0.5],
      [frame("land2"), firstMark, far, 0.625],
    ] as const) {
      assert.ok(aim.in.type === "between");
      assert.deepEqual(aim.in.members.map((one) => one.frame), [start, end]);
      assert.deepEqual(aim.in.members.map(({ weight }) => numberOf(weight)), [1 - share, share]);
    }
    return readSupports(group, "a").way.statements.filter((one) => one.type === "relation");
  };
  assert.deepEqual(land(0.25), land(0.75));
});

test("a marked transfer keeps separate draws for loading, swing time and the second wait", () => {
  const draw = () => ({ type: "drawn", law: "even", mean: 0.4, deviation: 0.02, per: "occurrence" } as const);
  const loads = draw(), seconds = draw(), waits = draw();
  const by = (secondWait: boolean) => {
    let targets = 0;
    const group = AutoMovieMotionWalk.onMarks({
      id: "cross", from: STAGE_START, body: "a", loads, seconds, shared: 0.25,
      opening: { left: "off2", right: "off1" },
      marks: [
        {
          side: "right", until: null, lift: 0.06, leans: 0.35,
          get to() {
            ++targets;
            return shifted(onPart("board", "near"), { z: draw() });
          },
        },
        { side: "left", until: null, to: onPart("board", "far"), lift: 0.08, leans: 0.65, ...(secondWait ? { waits } : {}) },
      ],
    });
    assert.equal(targets, 1);
    const { frame } = courseGoals(group, "a");
    const target = findStatement(group, "way/touch2", "relation").a;
    assert.ok(target.type === "offset" && target.shift?.z);
    assert.deepEqual(target.from, onPart("board", "near"));
    assert.deepEqual(target.shift.z, draw());
    assert.notEqual(target.shift.z, seconds);
    for (const [goal, member] of [
      [frame("mid1", "rightSole"), 1], [frame("land1"), 1], [frame("land2"), 0],
    ] as const) {
      assert.ok(goal.in.type === "between");
      assert.equal(goal.in.members[member]!.frame, target);
    }
    return group;
  };
  const plain = by(false), delayed = by(true);
  const withoutWait = (group: typeof plain) => group.statements.filter(({ id }) => id !== "off2");
  assert.deepEqual(withoutWait(plain), withoutWait(delayed));
  const { delay } = readSupports(delayed, "a");
  assert.equal(delay("off1"), loads);
  assert.equal(delay("off2"), waits);
  for (const phase of ["mid1", "land1", "mid2", "land2"]) {
    const span = delay(phase);
    assert.ok(typeof span === "object" && span.type === "sum");
    assert.deepEqual(span.terms, [{ value: 1 }, { value: 0.25, factor: -1 }]);
    assert.ok(Array.isArray(span.factor));
    assert.equal(span.factor[0], seconds);
    assert.equal(span.factor[1], 0.5);
  }
  const overlap = readSupports(plain, "a").delay("off2");
  assert.ok(typeof overlap === "object" && overlap.type === "sum");
  assert.equal(overlap.terms[0]!.value, seconds);
  assert.equal(overlap.terms[0]!.factor, 0.25);
});

test("a drawn quantity of a step or of the whole walk has one name wherever the walk uses it", (): void => {
  const names = sharedDraws(declaredWalk({
    ...inTurn([
      { side: "left", x: drawnAbout(0.01), z: drawnAbout(0.5), turn: drawnAbout(4), slope: drawnAbout(5), seconds: drawnAbout(0.62) },
      { side: "right", z: 1 }, { side: "left", z: 1 },
    ]),
    shared: drawnAbout(0.22), toes: drawnAbout(8), passes: drawnAbout(0.04), lowers: drawnAbout(-0.02), leans: drawnAbout(0.05),
    arms: { swings: drawnAbout(0.28), out: drawnAbout(0.41) }, trunk: { pelvis: drawnAbout(3), chest: drawnAbout(7) },
  }));
  assert.equal(names.size, 14);
});

test("even steps of a drawn length with a tabled double support are the literal ones for each performer", () => {
  const shared = { type: "table", by: "caution", rows: [{ at: 0, value: 0.2 }, { at: 1, value: 0.4 }] } as const;
  const gait = { ...EVEN, id: "walks", from: STAGE_START, body: "a", by: "scene", passes: 3, seconds: 0.5, lifts: 0.05 } as const;
  const varied = AutoMovieMotionWalk.evenly({ ...gait, step: drawnAbout(0.6), shared });
  assert.deepEqual(sharedDraws(varied), new Map([[0.6, "@Passage/stepLength"]]));
  const text = JSON.stringify(varied);
  const uses = (value: unknown): number => text.split(JSON.stringify(value)).length - 1;
  const named = uses({ type: "shared", id: "@Passage/doubleSupport", number: shared });
  assert.ok(named > 1);
  assert.equal(uses(shared), named, "the double support outside its name");
  // The heel comes down as the swing ends, and stays until the other foot lands half a pass later.
  for (const [row, stand] of ([[0.4, 0.9], [0.3, 0.8]] as const).entries()) {
    const read = resolveVaried(varied, row);
    assert.deepEqual(read, resolveVaried(AutoMovieMotionWalk.evenly({ ...gait, step: 0.6, shared: shared.rows[row]!.value }), row));
    for (const { statements } of findStatement(read, "way/pass", "cycle").members) {
      const heel = statements.find((one) => one.type === "relation");
      assert.ok(heel?.type === "relation");
      const { from, to } = heel.during;
      assert.ok(from.type === "between" && to?.type === "between");
      near(from.share, stand[0]); near(to.share, stand[1]);
    }
  }
});

test("even steps draw the time of loading apart from that of a step, and each stand beside the passes reads what it waits for", () => {
  const { beside, period, arrives, loads } = AutoMovieMotionWalk.evenSteps({
    ...EVEN, on: "Sole", body: "a", stood: STAGE_START, begins: "walks/begin", stops: "walks/end", by: "scene", step: 0.5, passes: 2, shared: 0.2, lifts: 0.05,
    loads: drawnAbout(0.35), seconds: drawnAbout(0.6),
  });
  assert.deepEqual(sharedDraws({ beside, period, arrives, loads }), new Map([[0.35, "@Passage/loads"], [0.6, "@Passage/stepSeconds"]]));
  const [LOADS, SECONDS] = ["@Passage/loads", "@Passage/stepSeconds"];
  const offsetOf = (moment: IAutoMovieInstantReference | null | undefined) => {
    assert.ok(moment?.type === "instant");
    return moment.offset ?? 0;
  };
  for (const [value, names, second] of [
    [loads, [LOADS], 0.35], [period.least, [SECONDS], 1.2], [period.most, [SECONDS], 1.2],
    // The right foot goes first. The left one stays down for a whole step more.
    [offsetOf(beside[0]?.to), [LOADS], 0.35], [offsetOf(beside[1]?.to), [LOADS, SECONDS], 0.95],
    // Of the last two landings the right one is a step before the end.
    [offsetOf(beside[2]?.from), [SECONDS], -0.6], [offsetOf(beside[3]?.from), [], 0],
    [offsetOf(arrives), [SECONDS], -0.3],
  ] as const) {
    assert.deepEqual([...new Set(JSON.stringify(value).match(/@Passage\/\w+/g))].sort(), names);
    near(resolveVaried(value, 0), second);
  }
});

test("over three marks one draw divides every step into both halves of its swing and the time on both feet", () => {
  const group = AutoMovieMotionWalk.onMarks({
    id: "marks", from: STAGE_START, body: "a", seconds: 0.6, shared: drawnAbout(0.25), loads: 0.3, opening: { left: "off1", right: "off2" },
    marks: [
      { side: "left", until: "off3", to: worldAt({ x: 0.1, y: 0, z: 0.4 }), lift: 0.06, leans: 0.5 },
      { side: "right", until: null, to: worldAt({ x: -0.1, y: 0, z: 0.8 }), lift: 0.06, leans: 0.5 },
      { side: "left", until: null, to: worldAt({ x: 0.1, y: 0, z: 1.2 }), lift: 0.06, leans: 0.5 },
    ],
  });
  assert.deepEqual(sharedDraws(group), new Map([[0.25, "@Passage/doubleSupport"]]));
  // Of 0.6 s both feet bear for 0.15 s, and each half of the swing takes 0.225 s.
  const { delay } = readSupports(resolveVaried(group, 0), "a");
  for (const step of [1, 2, 3]) {
    near(delay(`off${step}`), step === 1 ? 0.3 : 0.15);
    near(delay(`mid${step}`), 0.225);
    near(delay(`land${step}`), 0.225);
  }
});

test("a foot released at a moment that the walk does not have is told", (): void => {
  const result = compileActs({
    bodies: [GROUND, placeWalker({ id: "walker", legs: 2, height: 0.52, speed: 0, sole: { x: 0.03, z: 0.06 } })],
    statements: [AutoMovieMotionWalk.walk({
      id: "walks", from: STAGE_START, body: { id: "walker", names: { leftSole: "foot0", rightSole: "foot1" } },
      by: "scene", on: "Sole", arms: null, lifts: 0.07, loads: 0.4, shared: 0.25, seconds: 0.6,
      steps: [{ side: "left", z: 0.12, until: null }], opening: { left: "off1", right: "off7" },
    })],
  });
  assert.ok(!result.success);
  assert.ok(result.errors.some(({ path, reason }) => (path + reason).includes("off7")), JSON.stringify(result.errors));
});

test("on marks a foot swings from where it stands over to its mark and stays there until it leaves again", (): void => {
  const until = { ...STAGE_START, offset: 0.4 };
  const places = [worldAt({ x: 0.1, y: 0, z: 0.4 }), worldAt({ x: -0.1, y: 0, z: 0.8 }), worldAt({ x: 0.1, y: 0.2, z: 1.2 })] as const;
  const group = AutoMovieMotionWalk.onMarks({
    id: "marks", from: STAGE_START, until, body: "a", seconds: 0.6, shared: 0.25, loads: 0.3, ground: onPart("ground", "top"),
    opening: { left: "off1", right: "off2" },
    marks: [
      { side: "left", until: "off3", to: places[0], waits: 0.2, lift: 0.06, leans: 0.55 },
      { side: "right", until: null, to: places[1], lift: 0.06, leans: 0.5 },
      { side: "left", until: null, to: places[2], lift: 0.3, leans: 0.5 },
    ],
  });
  // The swing, the landing and the next step refer to one mark.
  const [first, second, third] = places.map((place, index) => ({ ...place, shared: `@Passage/mark${index}` }));
  const touch = (index: number) => {
    const { a, b, during } = findStatement(group, `way/touch${index}`, "relation");
    const [from, to] = [during.from, during.to].map((one) => one?.type === "instant" ? one.id : null);
    return [b, a, from, to];
  };
  const [left, right] = [facing(onPart("a", "leftSole")), facing(onPart("a", "rightSole"))];
  assert.deepEqual([0, 1, 2, 3, 4].map(touch), [
    [left, onPart("ground", "top"), "@Passage/begin", "@Passage/off1"], [right, onPart("ground", "top"), "@Passage/begin", "@Passage/off2"],
    [left, first, "@Passage/land1", "@Passage/off3"], [right, second, "@Passage/land2", null], [left, third, "@Passage/land3", null],
  ]);
  const swings = (index: number) => {
    const { aim } = findStatement(group, `way/named0At${3 * index + 1}`, "goal");
    assert.ok(aim.type === "frame" && aim.in?.type === "between");
    return [aim.in.members.map(({ frame }) => frame), aim.hold?.y];
  };
  // The third step leaves the mark of the first one.
  assert.deepEqual(swings(2), [[first, third], { type: "held", value: 0.3 }]);
  assert.equal(findStatement(group, "off1", "instant").bounds?.[0]?.prefers, 0.2);
  const cut = findStatement(group, "way", "group").until;
  assert.ok(cut?.type === "instant" && cut.offset === 0.4, "a stated end calls every later step off");
});
