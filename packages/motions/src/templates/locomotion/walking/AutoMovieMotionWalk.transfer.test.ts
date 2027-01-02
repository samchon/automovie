import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { expect, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { openingOf } from "../../../internal/test/openingOf";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertCutParity } from "../../../internal/test/staging/assertCutParity";
import { assertMirrored } from "../../../internal/test/staging/assertMirrored";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRelationChange } from "../../../internal/test/staging/assertRelationChange";
import { assertSupportRate } from "../../../internal/test/staging/assertSupportRate";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { actFailures, playActs } from "../../../internal/test/staging/playActs";
import { assertInterrupted } from "../../../internal/test/staging/playInterrupted";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

const ground = onPart("ground", "top");
const clock = { loads: 0.35, seconds: 0.6, shared: 0.25 };
const at = (id: string) => ({ type: "instant" as const, id: "@Passage/" + id });
const motion = { ...clock, id: "cross", from: { ...STAGE_START, offset: 0.15 } };
const executions = new Map<string, number>();
useStageCompiler({
  observe({ type, name }) {
    if (type === "execute") executions.set(name, (executions.get(name) ?? 0) + 1);
  },
});

test.each(["left", "right"] as const)("transfer off the %s foot preserves the other rest and both swing origins", (side) => {
  const other = side === "left" ? "right" : "left";
  const sign = side === "left" ? 1 : -1;
  const mark = shifted(ground, { x: sign * 0.1, z: 0.2 }, rotatedBy("y", sign * 15));
  const make = (z: number) => {
    const turntable = shifted(onPart("turntable", "top"), { z });
    const group = AutoMovieMotionWalk.onMarks({
      ...motion, body: "actor", ground, rests: { [side]: turntable }, opening: openingOf(side, "off1", "off3"),
      marks: [
        { side, until: "off2", lift: 0.05, leans: 0.5, to: mark, waits: 0.4 },
        { side, until: null, lift: 0.05, leans: 0.5, to: shifted(mark, { z: 0.1 }) },
        { side: other, until: null, lift: 0.05, leans: 0.5, to: shifted(mark, { x: -sign * 0.2 }) },
      ],
    });
    // Contact, swing and hips refer to one named support. The sole keeps the place on it that it had at the begin.
    const rest = { ...turntable, shared: `@Passage/${side}Rest` };
    const stood = { type: "carried", frame: facing(held(onPart("actor", side + "Sole"), at("begin"))), from: held(rest, at("begin")), to: rest };
    const release = findStatement(group, "way/named0At0", "goal");
    assert(release.aim.type === "frame");
    assert.deepEqual(release.aim.frame, { type: "mass", bodies: ["actor"] });
    assert.deepEqual(release.aim.in, facing(onPart("actor", other + "Sole")));
    assert.deepEqual(release.approach?.from, at("begin"));
    assert.equal(findStatement(group, "off1", "instant").bounds?.[0]?.prefers, 0.4);
    const initial = [0, 1].map((i) => findStatement(group, "way/touch" + i, "relation"));
    assert.deepEqual(initial[side === "left" ? 0 : 1]!.a, rest);
    const stays = initial[side === "left" ? 1 : 0]!;
    assert.deepEqual(stays.a, ground);
    assert.deepEqual(stays.during.to, at("off3"));
    for (const [i, from] of [stood, { ...mark, shared: "@Passage/mark0" }].entries()) {
      const goal = findStatement(group, "way/named0At" + (3 * i + 1), "goal");
      assert(goal.aim.type === "frame" && goal.aim.in.type === "between");
      assert.deepEqual(goal.aim.in.members[0]!.frame, from);
      assert.deepEqual(goal.approach?.from, at("off" + (i + 1)));
    }
    return stays;
  };
  assert.deepEqual(make(0), make(0.08));
});

test.each([1, 2])("walk and onMarks declare their own releases for %i walkers", (count) => {
  for (let i = 0; i < count; ++i) {
    const group = AutoMovieMotionWalk.walk({
      ...motion, body: "actor" + i, by: "scene", on: "Sole", arms: null, lifts: 0.06,
      steps: [{ side: "left", z: 0.08, until: "off2" }, { side: "left", z: 0.16, until: null }, { side: "right", z: 0.16, until: null }],
      opening: { left: "off1", right: "off3" },
    });
    for (const [index, part] of ["leftSole", "leftSole", "rightSole"].entries()) {
      const goal = findStatement(group, "way/named0At" + (3 * index + 1), "goal");
      assert(goal.aim.type === "frame");
      assert.deepEqual(goal.aim.frame, onPart("actor" + i, part));
      assert.deepEqual(goal.approach?.from, at("off" + (index + 1)));
    }
  }
});

const walker = (i: number) => placeWalker({
  id: "walker" + i, legs: 2, height: 0.52, speed: 0, x: 1.5 * i, sole: { x: 0.03, z: 0.06 },
});

test.each([1, 2])("public courses keep planted material through a repeated step with %i walkers", (count) => {
  const walkers = Array.from({ length: count }, (_, i) => walker(i));
  const statements = walkers.flatMap(({ id }, i) => {
    // Both courses take their rests from the soles at the delayed begin.
    const stand = AutoMovieMotionContact.bear({
      id: id + "Wait", from: STAGE_START, lasts: motion.from, balanced: [id], pose: UNSTATED,
      ends: [
        { a: ground, b: onPart(id, "foot0"), hold: keptFrom(STAGE_START) },
        { a: ground, b: onPart(id, "foot1"), hold: keptFrom(STAGE_START) },
      ],
    });
    const props = {
      ...motion, id: id + "Steps", body: { id, names: { leftSole: "foot0", rightSole: "foot1" } },
      opening: { left: "off1", right: "off3" },
    };
    const steps = [
      { side: "left", z: 0.08, until: "off2" }, { side: "left", z: 0.16, until: null }, { side: "right", z: 0.16, until: null },
    ] as const;
    const target = ({ side, z, until }: typeof steps[number]) => ({
      side, until, lift: 0.04, leans: 0.5, to: shifted(ground, { x: i * 1.5 + (side === "left" ? 0.1 : -0.1), z }),
    });
    const course = i === 0
      ? AutoMovieMotionWalk.onMarks({ ...props, ground, marks: [target(steps[0]), target(steps[1]), target(steps[2])] })
      : AutoMovieMotionWalk.walk({ ...props, steps, by: "scene", on: "Sole", lifts: 0.07, arms: null });
    return [stand, course];
  });
  const { played, errors } = drawActs({ bodies: [GROUND, ...walkers], statements, seconds: 2.4 });
  const before = new Map(executions);
  const misses: string[] = [];
  for (const [i, { id }] of walkers.entries()) {
    const time = (name: string) => played.second(id + "Steps/" + name);
    const check = (value: number, label: string, tolerance = 0.001) => {
      if (!(value <= tolerance)) misses.push(id + " " + label + " " + value);
    };
    check(Math.abs(time("begin") - 0.15), "delayed begin");
    check(Math.abs(time("off1") - 0.5), "delayed transfer");
    for (const name of ["off1", "mid1", "land1", "off2", "mid2", "land2", "off3", "mid3", "land3"]) {
      const t = time(name);
      check(distanceOf(played.frame(id, null, t, "left").position, played.frame(id, null, t).position), name);
    }
    for (const [foot, begin, end, z] of [
      [0, "begin", "off1", 0], [1, "begin", "off3", 0],
      [0, "land1", "off2", 0.08], [0, "land2", null, 0.16], [1, "land3", null, 0.16],
    ] as const) {
      const start = time(begin);
      const stop = end === null ? played.motion.interval.end : time(end);
      const target = { x: 1.5 * i + (foot === 0 ? 0.1 : -0.1), y: 0, z };
      const corners = [-0.03, 0.03].flatMap((x) => [-0.06, 0.06].map((z) => ({
        position: { x, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      })));
      const history = corners.map(() => [] as IAutoMovieVector3[]);
      let gap = 0, slip = 0, miss = 0;
      const sample = (second: number, side: "left" | "right") => {
        const pose = played.frame(id, "foot" + foot, second, side);
        miss = Math.max(miss, distanceOf(pose.position, target));
        const place = AutoMovieGeometryRigidTransform.prepareCompose(pose);
        for (const [k, corner] of corners.entries()) {
          const point = place(corner).position;
          gap = Math.max(gap, Math.abs(point.y));
          for (const prior of history[k]!) slip = Math.max(slip, Math.hypot(point.x - prior.x, point.z - prior.z));
          history[k]!.push(point);
        }
      };
      const interval = (from: number, to: number) => {
        const n = Math.ceil(30 * (to - from));
        for (let j = 0; j < n; ++j) sample(from + (to - from) * j / n, "right");
        sample(to, "left");
      };
      if (begin === "begin") interval(0, start);
      interval(start, stop);
      check(miss, begin + " landing");
      check(gap, begin + " gap or penetration");
      check(slip, begin + " material slip");
    }
  }
  assert.deepEqual(executions, before);
  assert.deepEqual({ errors, misses }, { errors: [], misses: [] });
});

test("without initial contacts both soles fall freely before the delayed transfer", () => {
  const body = walker(0);
  const seconds = motion.from.offset;
  const played = playActs({ bodies: [body], statements: [], seconds });
  assert.deepEqual(played.motion.relations, []);
  for (const foot of ["foot0", "foot1"])
    for (const t of [seconds / 2, seconds])
      assertNear(played.frame(body.id, foot, t, "left").position.y, -STAGE_GRAVITY * t * t / 2, foot, 0.001);
});

test("the shanks meet the floor before the delayed transfer without declared contacts", () => {
  const body = walker(0);
  const seconds = motion.from.offset;
  const played = playActs({ bodies: [GROUND, body], statements: [], seconds });
  assert.deepEqual(played.motion.relations, []);

  // The soles are sites. Each shank capsule ends 30 mm up the inclined
  // lower leg, with a 15 mm cap below that centre.
  const drop = 0.03 * (0.52 / 0.6) - 0.015;
  const contact = Math.sqrt(2 * drop / STAGE_GRAVITY);
  for (const leg of [0, 1]) {
    for (const t of [0, contact / 2, contact, seconds / 2, seconds]) {
      const pose = played.pose(body.id, t, t === 0 ? "right" : "left");
      const sole = pose("foot" + leg).position.y;
      const knee = pose("shank" + leg).position.y;
      const gap = sole + (knee - sole) * (0.03 / 0.3) - 0.015;
      const fall = Math.min(drop, STAGE_GRAVITY * t * t / 2);
      assertNear(sole, -fall, "sole " + leg + " at " + t, 0.001);
      assertNear(gap, drop - fall, "shank " + leg + " at " + t, 0.001);
    }
  }
});

test.each([0.15, 0.85])("a moving platform carries both footholds when the hips land at share %s", (leans) => {
  const ground = onPart("platform", "top");
  const speed = { ...ORIGIN, z: 0.04 };
  const { played, errors, warnings } = drawActs({
    seconds: 1.5, gravity: 0,
    bodies: [
      placeBox({ id: "platform", half: { x: 1, y: 0.1, z: 1 }, mass: 25, at: { ...ORIGIN, y: -0.1 }, velocity: speed }),
      placeWalker({ id: "walker", legs: 2, height: 0.52, speed: speed.z, sole: { x: 0.03, z: 0.06 } }),
    ],
    statements: [
      {
        type: "path", id: "ride", during: during(STAGE_START, { ...STAGE_START, offset: 1.5 }), pace: { type: "keyed" },
        course: {
          type: "points", frame: ground, in: { type: "world" },
          points: [
            { at: STAGE_START, place: ORIGIN, velocity: speed },
            { at: { ...STAGE_START, offset: 0.75 }, place: { ...ORIGIN, z: 0.03 }, velocity: speed },
            { at: { ...STAGE_START, offset: 1.5 }, place: { ...ORIGIN, z: 0.06 }, velocity: speed },
          ],
          attitude: { type: "keyed", keys: [{ at: STAGE_START, rotation: LEVEL }] },
        },
      },
      AutoMovieMotionWalk.onMarks({
        id: "cross", from: STAGE_START, ground, body: { id: "walker", names: { leftSole: "foot0", rightSole: "foot1" } },
        seconds: 0.6, shared: 0.25, loads: 0.4,
        opening: { left: "off1", right: null },
        marks: [{ side: "left", until: null, to: shifted(ground, { x: 0.1, z: 0.12 }), lift: 0.04, leans }],
      }),
    ],
  });
  assert.deepEqual(errors, []);
  assertActJoins(played, "walker", [null, "foot0", "foot1"], ["cross/off1", "cross/mid1", "cross/land1"]);
  const off = played.second("cross/off1");
  const mid = played.second("cross/mid1");
  const land = played.second("cross/land1");
  assertNear(land - off, 0.45, "swing");
  assert.ok(played.frame("walker", "foot0", mid).position.y > 0.02);
  for (const t of [off, mid, land, 1.25]) {
    const deck = played.frame("platform", "top", t).position.z;
    assertNear(deck, 0.04 * t, "platform at " + t);
    assertNear(played.frame("walker", "foot1", t).position.z, deck, "standing foot at " + t);
    if (t >= land) assertNear(played.frame("walker", "foot0", t).position.z, deck + 0.12, "landed foot at " + t);
  }
  // With no weight or pull the feet cannot accelerate the trunk sideways on the deck.
  const root = played.frame("walker", null, land).position;
  assertNear(root.x, 0, "the trunk keeps its lateral speed of zero");
  const goal = played.report.statements.find(({ statement }) => statement.path.join("/") === "cross/way/rootAt2");
  const x = goal?.answers.find(({ part }) => part === "x")?.outcome;
  assert.ok(x?.type === "nearest" && x.remains.unit === "m", JSON.stringify(goal));
  assertNear(Math.abs(x.remains.value), Math.abs(root.x - (leans === 0.15 ? -0.07 : 0.07)), "reported lateral miss");
  assert.ok(warnings.some(({ kind, reason }) => kind === "missed" && reason.includes("rootAt2")),
    JSON.stringify(warnings.map(({ kind, path, reason }) => ({ kind, path, reason }))));
  assertNear(distanceOf(velocityAt(played, "walker", "foot0", off, "left"), speed), 0, "departs with platform", 0.001);
  assertNear(distanceOf(velocityAt(played, "walker", "foot0", land, "right"), speed), 0, "lands with platform", 0.001);
});

/** A walker that loads one foot, steps with the other and lands with the hips at a share of the way. */
const loadedStep = (leans: number, side: AutoMovieBodySide) => ({
  bodies: [GROUND, placeWalker({ id: "walker", legs: 2, height: 0.52, speed: 0, sole: { x: 0.03, z: 0.06 } })],
  course: {
    id: "cross", from: STAGE_START, ground, body: { id: "walker", names: { leftSole: "foot0", rightSole: "foot1" } },
    seconds: 0.6, shared: 0.25, loads: 0.4,
    opening: openingOf(side, "off1", null),
    marks: [{ side, until: null, to: shifted(ground, { x: side === "left" ? 0.1 : -0.1, z: 0.12 }), lift: 0.04, leans }],
  } satisfies AutoMovieMotionWalk.IMarks,
});

test.each([0.15, 0.85])("a loaded walker at share %s moves in mirror images from either foot", (leans) => {
  const does = (side: AutoMovieBodySide) => {
    const { bodies, course } = loadedStep(leans, side);
    return playActs({ seconds: 1.5, bodies, statements: [AutoMovieMotionWalk.onMarks(course)] });
  };
  const plays = { left: does("left"), right: does("right") };
  const moments = ["cross/off1", "cross/mid1", "cross/land1"];
  assertMirrored(plays, moments.flatMap((moment) => [
    [moment, "walker", (side: AutoMovieBodySide) => (side === "left" ? "foot0" : "foot1")],
    [moment, "walker", (side: AutoMovieBodySide) => (side === "left" ? "foot1" : "foot0")],
  ] as const));
  // The mass lies at the root, so the hips are the centre that the load moves.
  for (const moment of moments) {
    const [left, right] = [plays.left, plays.right].map((play) => play.frame("walker", null, play.second(moment)).position);
    assertNear(left!.x, -right!.x, `the hips at ${moment}, x`);
    for (const axis of ["y", "z"] as const) assertNear(left![axis], right![axis], `the hips at ${moment}, ${axis}`);
  }
});

test.each([
  [0.15, "left"], [0.85, "left"],
  [0.15, "right"], [0.85, "right"],
] as const)("a loaded walker shifts the hips between the same marks at share %s stepping %s", (leans, side) => {
  const sign = side === "left" ? 1 : -1;
  const foot = side === "left" ? "foot0" : "foot1";
  const { bodies, course } = loadedStep(leans, side);
  const played = playActs({ seconds: 1.5, bodies, statements: [AutoMovieMotionWalk.onMarks(course)] });
  assertActJoins(played, "walker", [null, "foot0", "foot1"], ["cross/off1", "cross/mid1", "cross/land1"]);
  const off = played.second("cross/off1");
  const mid = played.second("cross/mid1");
  const land = played.second("cross/land1");
  assertNear(off, 0.4, "weight transfer", 0.001);
  assertNear(mid, 0.625, "swing midpoint", 0.001);
  assertNear(land, 0.85, "touchdown", 0.001);
  const supporting = side === "left" ? "foot1" : "foot0";
  const stays = side === "left" ? "touch1" : "touch0";
  const support = ["cross/way/" + stays];
  assertRelationChange(played, off, ["cross/way/touch0", "cross/way/touch1"], support);
  assertRelationChange(played, land, support, [...support, "cross/way/touch2"]);
  for (const second of [off, (off + mid) / 2, mid, (mid + land) / 2, land, 1.25]) {
    const plant = played.frame("walker", supporting, second).position;
    assertNear(distanceOf(plant, { x: -0.1 * sign, y: 0, z: 0 }), 0, "bearing at " + second, 0.001);
    if (second >= land)
      assertNear(distanceOf(played.frame("walker", foot, second).position, { x: 0.1 * sign, y: 0, z: 0.12 }), 0, "landed at " + second, 0.001);
  }
  const hips = played.frame("walker", null, land).position;
  const root = played.report.statements.find(({ statement }) => statement.path.join("/") === "cross/way/rootAt2");
  const release = played.report.statements.find(({ statement }) => statement.path.join("/") === "cross/way/named0At0");
  const details = () => JSON.stringify({
    leans, side, answers: root?.answers, release: release?.answers,
    path: [played.second("cross/off1"), played.second("cross/mid1"), land, 1.25].map((second) => ({
      second, hips: played.frame("walker", null, second).position,
      leftFoot: played.frame("walker", "foot0", second).position,
      rightFoot: played.frame("walker", "foot1", second).position,
    })),
  });
  // The massless legs leave the mass at the root. Its departure spread is 4.3% of the leg span.
  const span = AutoMovieGeometryMath.hypot(0.52, 0.1);
  const mass = played.frame("walker", null, off).position;
  assertNear(mass.x, -0.1 * sign, details, 0.043 * span);
  assertNear(mass.z, 0, details, 0.043 * span);
  // The targets are 0.14 m apart. Each allows 10.8% of the root-to-foot distance.
  assertNear(hips.x, sign * (leans === 0.15 ? -0.07 : 0.07), details, 0.108 * span);
  assertNear(hips.z, 0.12 * leans, details, 0.108 * span);
  for (const direction of ["x", "z"])
    assert.equal(root?.answers.find(({ part }) => part === direction)?.outcome.type, "met", JSON.stringify(root));
  for (const direction of ["x", "z"])
    if (release?.answers.find(({ part }) => part === direction)?.outcome.type !== "met") assert.fail(details());
  assertSupportRate(played, "walker", foot, "cross/off1", "leaves");
  assertSupportRate(played, "walker", foot, "cross/land1", "lands");

  // Stop between the lift and the midpoint, with only the opposite sole still bearing.
  const stop = 0.55;
  const act = AutoMovieMotionWalk.onMarks({ ...course, until: { type: "instant", id: "cut" } });
  const interrupted = drawActs({
    bodies, seconds: 1.5,
    statements: [{ type: "instant", id: "cut", at: { type: "second", second: stop } }, act],
  });
  // A braking error after release must not hide a change to the incoming step.
  expect.soft(actFailures(interrupted)).toStrictEqual([]);
  const cut = interrupted.played;
  const hip = side === "left" ? "hip0" : "hip1";
  const index = cut.motion.bodies.findIndex(({ id }) => id === "walker");
  const walker = cut.motion.bodies[index]!;
  const hipAxis = walker.rig.coordinates.findIndex(({ of, axis }) => of === hip && axis === "swing");
  assert.ok(hipAxis >= 0, hip);
  const readSwing = (play: typeof played, limit: "left" | "right") => {
    assert.equal(play.motion.bodies[index]?.id, "walker");
    const subject = play.motion.bodies[index]!;
    const coordinate = subject.rig.coordinates[hipAxis];
    assert.equal(coordinate?.of, hip);
    assert.equal(coordinate?.axis, "swing");
    const sample = play.reader.read({ second: stop, side: limit, rates: true }).bodies[index];
    assert.ok(sample?.type === "present" && sample.rates);
    const placement = subject.placements.find(({ interval: { start, end } }) =>
      limit === "left" ? start < stop && stop <= end : start <= stop && stop < end);
    assert.ok(placement);
    const segment = (number: number) => {
      const curve = play.motion.curves[number];
      if (!curve) return null;
      const { piece } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
        curve.times, stop, limit, curve.repeats?.count,
      );
      return [curve.times[piece], curve.times[piece + 1]];
    };
    const holder = placement.type === "held" ? {
      body: play.motion.bodies[placement.body]!.id, link: placement.link, relation: placement.relation,
      statement: play.motion.relations[placement.relation]!.statement,
    } : null;
    return {
      value: sample.values[hipAxis]!, rate: sample.rates[hipAxis]!,
      hipSegment: segment(subject.coordinates[hipAxis]!), rootSegment: segment(placement.place),
      interval: placement.interval, holder, root: play.frame("walker", null, stop, limit).position,
    };
  };
  const whole = readSwing(played, "left");
  const before = readSwing(cut, "left");
  const after = readSwing(cut, "right");
  const seam = JSON.stringify({ hip, stop, whole, before, after });
  expect.soft(Math.abs(before.value - whole.value), seam).toBeLessThanOrEqual(0.5);
  expect.soft(Math.abs(before.rate - whole.rate), seam).toBeLessThanOrEqual(0.5);
  expect.soft(Math.abs(after.value - before.value), seam).toBeLessThanOrEqual(0.5);
  expect.soft(Math.abs(after.rate - before.rate), seam).toBeLessThanOrEqual(0.5);
  expect.soft(() => assertInterrupted(cut, act, "walker", foot, stop, [stays]), seam).not.toThrow();
  expect.soft(() => assertCutParity(played, cut, "cross", stop), seam).not.toThrow();

  // Acceleration is linear on the first outgoing cubic of the combined motion.
  const curve = cut.motion.curves[walker.coordinates[hipAxis]!];
  assert.ok(curve && curve.width === 1, seam);
  const { piece, seconds, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    curve.times, stop, "right", curve.repeats?.count,
  );
  assert.ok(!outside, seam);
  for (const offset of [seconds, curve.times[piece + 1]! - curve.times[piece]!]) {
    const acceleration = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(curve.coefficients, 4 * piece, offset);
    expect.soft(Math.abs(acceleration), `${seam} at cubic offset ${offset} s`).toBeLessThanOrEqual(10800);
  }
  for (const site of [foot, supporting]) {
    const incoming = velocityAt(played, "walker", site, stop, "left");
    for (const limit of ["left", "right"] as const) {
      const where = `${site} at cancellation from the ${limit}`;
      const pose = cut.frame("walker", site, stop, limit);
      expect.soft(distanceOf(pose.position, played.frame("walker", site, stop, "left").position), where).toBeLessThanOrEqual(0.001);
      expect.soft(distanceOf(velocityAt(cut, "walker", site, stop, limit), incoming), where + " speed").toBeLessThanOrEqual(0.001);
    }
  }
  assertActJoins(cut, "walker", [null, foot, supporting], ["cross/off1", "cut"]);
  assertSupportRate(cut, "walker", foot, "cross/off1", "leaves");
  assertRelationChange(played, stop, support, support);
  const departure = cut.second("cross/off1");
  assertRelationChange(cut, departure, ["cross/way/touch0", "cross/way/touch1"], support);
  const transfer = cut.report.statements.find(({ statement }) => statement.path.join("/") === "cross/way/named0At0");
  const weight = cut.frame("walker", null, departure).position;
  assertNear(weight.x, -0.1 * sign, "mass before cancellation", 0.043 * span);
  assertNear(weight.z, 0, "mass before cancellation", 0.043 * span);
  for (const axis of ["x", "z"])
    assert.equal(transfer?.answers.find(({ part }) => part === axis)?.outcome.type, "met", JSON.stringify(transfer));
  for (const play of [played, cut]) {
    const plant = play.frame("walker", supporting, stop, "left").position;
    assertNear(distanceOf(plant, { x: -0.1 * sign, y: 0, z: 0 }), 0, "support into the cut", 0.001);
    const swing = play.frame("walker", foot, stop, "left").position;
    assert.ok(swing.y > 0.001 && swing.z > 0 && swing.z < 0.12, "the other foot is advancing in the air");
  }
});
