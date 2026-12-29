import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { facing } from "../../../internal/statement/facing";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

const ground = onPart("ground", "top");
const clock = { loads: 0.35, seconds: 0.6, shared: 0.25 };
const at = (id: string) => ({ type: "instant", id: "@Passage/" + id });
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
    const rest = shifted(onPart("turntable", "top"), { z });
    const group = AutoMovieMotionWalk.onMarks({
      ...motion, body: "actor", ground, rests: { [side]: rest },
      marks: [
        { side, lift: 0.05, to: mark, waits: 0.4 },
        { side, lift: 0.05, to: shifted(mark, { z: 0.1 }) },
        { side: other, lift: 0.05, to: shifted(mark, { x: -sign * 0.2 }) },
      ],
    });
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
    for (const [i, from] of [rest, mark].entries()) {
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
      steps: [{ side: "left", z: 0.08 }, { side: "left", z: 0.16 }, { side: "right", z: 0.16 }],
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
    };
    const steps = [
      { side: "left", z: 0.08 }, { side: "left", z: 0.16 }, { side: "right", z: 0.16 },
    ] as const;
    const target = ({ side, z }: typeof steps[number]) => ({
      side, lift: 0.04, to: shifted(ground, { x: i * 1.5 + (side === "left" ? 0.1 : -0.1), z }),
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
