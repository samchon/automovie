import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import type { IAutoMovieStagingStatement } from "@automovie/interface";
import { test } from "vitest";

import { animalHelpers } from "../../../internal/legged/animalHelpers";
import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeHorse } from "../../../internal/test/staging/placeHorse";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionAnimal } from "./AutoMovieMotionAnimal";

useStageCompiler();

const GROUND = onPart("ground", "top");
const TRUNK = onPart("horse", "trunk");

test("an absent support is reported for planted feet while the act keeps its clock", (): void => {
  const { played, errors } = drawActs({
    seconds: 1,
    bodies: [placeWalker({ id: "carrier", legs: 2, height: 0.52, speed: 0 })],
    statements: [AutoMovieMotionAnimal.does({
      id: "wait", from: STAGE_START, body: "carrier", trunk: onPart("carrier"),
      ground: onPart("absentPlatform", "top"), size: 0.52, feet: ["foot0", "foot1"],
      what: { beats: [{ name: "ready", arrives: 0.4 }, { name: "done", arrives: 0.6 }] },
    })],
  });
  assertNear(played.second("wait/ready"), 0.4, "first beat");
  assertNear(played.second("wait/way/feet/ready"), played.second("wait/ready"), "feet share the first beat");
  assertNear(played.second("wait/way/feet/end"), played.second("wait/end"), "feet share the last beat");
  assertNear(played.second("wait/end"), 1, "remaining motion");
  assert.ok(errors.some(({ reason }) => reason.includes("absentPlatform")), JSON.stringify(errors));
  assert.equal(played.motion.relations.length, 0, "no invented support in world space");
});

test("planted feet follow a moving platform until the act is called off", (): void => {
  const cut = { ...STAGE_START, offset: 0.5 };
  const end = { ...STAGE_START, offset: 1 };
  const platform = placeBox({
    id: "ground", half: { x: 1, y: 0.1, z: 1 }, mass: 25, at: { x: 0, y: -0.1, z: 0 },
    velocity: { x: 0, y: 0, z: 0.04 },
  });
  const played = playActs({
    seconds: 1, gravity: 0,
    bodies: [platform, placeWalker({ id: "carrier", legs: 2, height: 0.52, speed: 0.04 })],
    statements: [
      {
        type: "path", id: "platform", during: { type: "interval", from: STAGE_START, to: end }, pace: { type: "keyed" },
        course: {
          type: "points", frame: GROUND, in: { type: "world" },
          points: [
            { at: STAGE_START, place: ORIGIN },
            { at: cut, place: { ...ORIGIN, z: 0.02 } },
            { at: end, place: { ...ORIGIN, z: 0.04 } },
          ],
          attitude: { type: "keyed", keys: [{ at: STAGE_START, rotation: LEVEL }] },
        },
      },
      AutoMovieMotionAnimal.does({
        id: "ride", from: STAGE_START, until: cut, body: "carrier", trunk: onPart("carrier"),
        ground: GROUND, size: 0.52, feet: ["foot0", "foot1"],
        what: { beats: [{ name: "done", arrives: 1, trunk: { z: 0.04 / 0.52 } }] },
      }),
    ],
  });
  assert.equal(played.motion.relations.length, 2);
  for (const { interval } of played.motion.relations) {
    assertNear(interval.start, 0, "planted from the start");
    assertNear(interval.end, 0.5, "contact ends at the cut");
  }
  const advance = played.frame("ground", "top", 0.5, "left").position.z - played.frame("ground", "top", 0).position.z;
  assertNear(advance, 0.02, "moving platform");
  for (const foot of ["foot0", "foot1"]) {
    const before = played.frame("carrier", foot, 0.5, "left").position;
    assertNear(before.z - played.frame("carrier", foot, 0).position.z, advance, "foot stays on its place on the platform");
    const after = played.frame("carrier", foot, 0.5).position;
    assertNear(AutoMovieGeometryMath.hypot(before.x - after.x, before.y - after.y, before.z - after.z), 0, "no jump at the cut");
  }
});

test("the moving platform keeps its declared keys with and without a rider", (): void => {
  const cut = { ...STAGE_START, offset: 0.5 };
  const end = { ...STAGE_START, offset: 1 };
  const results = (["alone", "through", "cut"] as const).map((mode) => {
    const platform = placeBox({
      id: "ground", half: { x: 1, y: 0.1, z: 1 }, mass: 25, at: { x: 0, y: -0.1, z: 0 },
      velocity: { x: 0, y: 0, z: 0.04 },
    });
    const feet = ["foot0", "foot1"];
    const { played, errors } = drawActs({
      seconds: 1, gravity: 0, report: ["corrections"],
      bodies: mode === "alone" ? [platform] : [platform, placeWalker({ id: "carrier", legs: 2, height: 0.52, speed: 0.04 })],
      statements: [
        {
          type: "path", id: "platform", during: { type: "interval", from: STAGE_START, to: end }, pace: { type: "keyed" },
          course: {
            type: "points", frame: GROUND, in: { type: "world" },
            points: [
              { at: STAGE_START, place: ORIGIN },
              { at: cut, place: { ...ORIGIN, z: 0.02 } },
              { at: end, place: { ...ORIGIN, z: 0.04 } },
            ],
            attitude: { type: "keyed", keys: [{ at: STAGE_START, rotation: LEVEL }] },
          },
        },
        ...(mode === "alone" ? [] : [AutoMovieMotionAnimal.does({
          id: "ride", from: STAGE_START, ...(mode === "cut" ? { until: cut } : {}), body: "carrier", trunk: onPart("carrier"),
          ground: GROUND, size: 0.52, feet,
          what: { beats: [{ name: "done", arrives: 1, trunk: { z: 0.04 / 0.52 } }] },
        })]),
      ],
    });
    const keys = [0, 0.5, 1].map((second) => {
      const z = played.frame("ground", "top", second, "left").position.z;
      const drift = mode === "alone" || (mode === "cut" && second > 0.5) ? [] : feet.map((foot) =>
        played.frame("carrier", foot, second, "left").position.z - played.frame("carrier", foot, 0).position.z - z);
      return { second, z, drift };
    });
    return {
      mode, keys, errors,
      corrections: played.report.corrections?.filter(({ coordinate }) => coordinate === null),
      answers: played.report.statements.filter(({ statement }) => statement.path.at(-1) === "platform"),
    };
  });
  assert.ok(results.every(({ errors, keys }) => !errors.length && keys.every(({ second, z, drift }) =>
    Math.abs(z - 0.04 * second) <= 0.001 && drift.every((value) => Math.abs(value) <= 0.001))), JSON.stringify(results));
});

function flatten(statements: readonly IAutoMovieStagingStatement[]): readonly IAutoMovieStagingStatement[] {
  return statements.flatMap((statement) => (statement.type === "group" ? [statement, ...flatten(statement.statements)] : [statement]));
}

test("animalHelpers.gait scales near tolerance, stride, lift and sink by body size", (): void => {
  const horse = animalHelpers.gait("walk", 1.5);
  const foal = animalHelpers.gait("walk", 0.6);
  assert.ok(Math.abs(horse.near - 0.02 * 1.5) <= 1e-12);
  assert.ok(Math.abs(foal.near - 0.02 * 0.6) <= 1e-12);
  assert.ok(Math.abs(horse.lift / foal.lift - 1.5 / 0.6) <= 1e-12);
  assert.ok(Math.abs(horse.stride.z / foal.stride.z - 1.5 / 0.6) <= 1e-12);
});

test("AutoMovieMotionAnimal.does leaves trunk y open for lie/sit, carries tucked leap hooves, and pivots rear over hind", (): void => {
  const lie = flatten(AutoMovieMotionAnimal.does({ id: "lie", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "lie" }).statements);
  const liePlaces = lie.filter((statement) => statement.type === "goal" && statement.id.startsWith("trunkPlace"));
  assert.equal(liePlaces.length, AutoMovieMotionAnimal.ACTS.lie.beats.length);
  for (const [index, goal] of liePlaces.entries()) {
    assert.equal(goal.type, "goal");
    assert.equal(goal.aim.type, "frame");
    // Beats 0..5 lie/rise with `y: null` (open height decided by ground rests); the final `stands` beat returns to `STAND` (`y: held 0`).
    if (index < liePlaces.length - 1) assert.equal(goal.aim.hold?.y?.type, "open");
    else assert.deepEqual(goal.aim.hold?.y, { type: "held", value: 0 });
  }
  const restRelations = lie.filter((statement) => statement.type === "relation");
  assert.ok(restRelations.some((statement) => statement.type === "relation" && JSON.stringify(statement.b) === JSON.stringify(facing(onPart("horse", "sternum")))));
  assert.ok(restRelations.some((statement) => statement.type === "relation" && JSON.stringify(statement.b) === JSON.stringify(facing(onPart("horse", "haunches")))));

  const sit = flatten(AutoMovieMotionAnimal.does({ id: "sit", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "sit" }).statements);
  const sitPlaces = sit.filter((statement) => statement.type === "goal" && statement.id.startsWith("trunkPlace"));
  assert.equal(sitPlaces.length, AutoMovieMotionAnimal.ACTS.sit.beats.length);
  for (const goal of sitPlaces) {
    assert.equal(goal.type, "goal");
    assert.equal(goal.aim.type, "frame");
    assert.equal(goal.aim.hold?.y?.type, "open");
  }

  const leap = flatten(AutoMovieMotionAnimal.does({ id: "leap", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "leap" }).statements);
  const tuckedGoals = leap.filter((statement) => statement.type === "goal" && statement.aim.type === "frame" && statement.aim.in.type === "carried");
  assert.ok(tuckedGoals.length >= 4);

  const rear = flatten(AutoMovieMotionAnimal.does({ id: "rear", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "rear" }).statements);
  const trunkPath = rear.find((statement) => statement.type === "path" && statement.id === "trunk");
  assert.notEqual(trunkPath, undefined);
  if (trunkPath?.type === "path" && trunkPath.course.type === "points") {
    assert.equal(trunkPath.course.frame.type, "carried");
    assert.equal(trunkPath.course.in.type, "held");
  }
});

test("AutoMovieMotionAnimal.does spin steps all four feet with positive contact spans and closing symmetry", (): void => {
  const spin = AutoMovieMotionAnimal.ACTS.spin;
  const order = new Map<string, number>([["begin", 0], ...spin.beats.map((beat, index) => [beat.name, index + 1] as const)]);
  // All four feet step and close square at 90 degrees with strictly positive stand durations.
  for (const foot of AutoMovieMotionAnimal.FEET) {
    const stands = spin.stands?.[foot];
    assert.ok(stands !== undefined && stands.length > 0, `spin missing stands for ${foot}`);
    for (const stand of stands) {
      const start = order.get(stand.from ?? "begin")!;
      if (stand.to !== null && stand.to !== undefined) {
        const stop = order.get(stand.to)!;
        assert.ok(stop > start, `spin.${foot} has non-positive stand ${stand.from}..${stand.to}`);
      }
    }
    assert.equal(stands.at(-1)?.turn, 90, `spin.${foot} does not close at 90 degrees`);
    assert.equal(stands.at(-1)?.to ?? null, null, `spin.${foot} last stand does not stay open`);
  }
  const staged = flatten(AutoMovieMotionAnimal.does({ id: "spin", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "spin" }).statements);
  const relations = staged.filter((statement) => statement.type === "relation");
  for (const foot of AutoMovieMotionAnimal.FEET) {
    const footContacts = relations.filter((statement) =>
      statement.type === "relation" && JSON.stringify(statement.b) === JSON.stringify(facing(onPart("horse", foot))));
    assert.ok(footContacts.length >= 3, `spin emitted fewer than 3 contacts for ${foot}`);
    assert.ok(footContacts.some((statement) => statement.type === "relation" && statement.a.type === "carried"));
  }
});

test("a mirrored spin changes support without unexplained jumps in its joint rates", (): void => {
  const ground = placeBox({ id: "ground", half: { x: 5, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
  const horse = placeHorse({ id: "horse", horse: "cob", at: ORIGIN });
  const start = horse.body.start!.place.rotation;
  const trunk = shifted(onPart("horse"), undefined, AutoMovieGeometryQuaternion.inverse(start));
  const { played, errors } = drawActs({
    seconds: animalHelpers.lasts("spin") + 0.4,
    bodies: [ground, horse.body], declarations: [horse.declaration],
    statements: [AutoMovieMotionAnimal.does({
      id: "spins", from: STAGE_START, body: "horse", trunk, ground: GROUND,
      size: horse.height, feet: AutoMovieMotionAnimal.FEET, what: "spin", mirrored: true,
    })],
  });
  const { motion } = played;
  const body = motion.bodies.find(({ id }) => id === "horse")!;
  const beats = AutoMovieMotionAnimal.ACTS.spin.beats.map(({ name }) => played.second(`spins/${name}`));
  const end = played.second("spins/end");
  const turn = AutoMovieGeometryQuaternion.multiply(
    played.frame("horse", null, end).rotation, AutoMovieGeometryQuaternion.inverse(played.frame("horse", null, 0).rotation),
  );
  const yaw = (180 / Math.PI) * AutoMovieGeometryMath.atan2(
    2 * (turn.x * turn.z + turn.w * turn.y), 1 - 2 * (turn.x * turn.x + turn.y * turn.y),
  );
  // Show the actual adjacent pieces at a failed seam, including the timing
  // of the closest event. A nearby event cannot authorize a rate jump.
  if (errors.length > 0) {
    const failures = new Set(errors.flatMap(({ value }) => Array.isArray(value) ? [value[0]] : []));
    const seams = Array.from(body.coordinates).flatMap((number, coordinate) => {
      if (number < 0) return [];
      const { times, coefficients } = motion.curves[number]!;
      return Array.from(times).flatMap((second, index) => {
        if (!failures.has(second) || index === 0 || index + 1 === times.length) return [];
        const before = times[index - 1]!;
        const after = times[index + 1]!;
        const left = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, 4 * (index - 1), second - before);
        const right = coefficients[4 * index + 1]!;
        const { of, axis } = body.rig.coordinates[coordinate]!;
        return [{ of, axis, before, second, after, left, right, change: Math.abs(left - right),
          pieces: Array.from(coefficients.slice(4 * (index - 1), 4 * (index + 1))) }];
      });
    });
    const worst = [...failures].map((second) => seams.filter((one) => one.second === second).sort((a, b) => b.change - a.change)[0]);
    const events = [...new Set(motion.events.map(({ second }) => second))];
    assert.deepEqual(errors, [], JSON.stringify({ beats, end, yaw, events, worst, reasons: errors.map(({ reason }) => reason) }));
  }
  assert.ok(yaw < -45, `mirrored spin turns in the opposite direction (${yaw})`);
  for (const [index, second] of beats.entries()) {
    assert.ok(second > (beats[index - 1] ?? 0));
    const a = played.frame("horse", null, second, "left").position;
    const b = played.frame("horse", null, second).position;
    assertNear(AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y, a.z - b.z), 0, `trunk at beat ${index}`, 0.01);
  }
  assertNear(beats.at(-1)!, end, "the last step ends the turn");
});

test("AutoMovieMotionAnimal.does plays through the SDK observing beat order, joins, and mirrored option", (): void => {
  const ground = placeBox({ id: "ground", half: { x: 5, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
  const horse = placeHorse({ id: "horse", horse: "cob", at: ORIGIN });
  const { x, y, z, w } = horse.body.start!.place.rotation;
  const trunk = shifted(onPart("horse"), undefined, { x: -x, y: -y, z: -z, w });
  const playSpin = (mirrored: boolean) => playActs({
    seconds: animalHelpers.lasts("spin") + 0.4,
    bodies: [ground, horse.body], declarations: [horse.declaration],
    statements: [AutoMovieMotionAnimal.does({
      id: "spins", from: STAGE_START, body: "horse", trunk, ground: GROUND,
      size: horse.height, feet: AutoMovieMotionAnimal.FEET, what: "spin", mirrored,
    })],
  });
  const plain = playSpin(false);
  const mirror = playSpin(true);
  const end: number = plain.second("spins/end");
  assert.ok(end > 0.5, "spin runs through its beats");
  const yawOf = (played: typeof plain, second: number): number => {
    const q0 = played.frame("horse", null, 0).rotation;
    const q1 = played.frame("horse", null, second).rotation;
    const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply(q1, { x: -q0.x, y: -q0.y, z: -q0.z, w: q0.w });
    // World +Z rotated by relative rotation dq (invariant to +/-q double cover).
    const fwdX: number = 2 * (x * z + w * y);
    const fwdZ: number = 1 - 2 * (x * x + y * y);
    return (AutoMovieGeometryMath.atan2(fwdX, fwdZ) * 180) / Math.PI;
  };
  const plainYaw: number = yawOf(plain, end);
  const mirrorYaw: number = yawOf(mirror, end);
  assert.ok(plainYaw > 45, `plain spin turns positive yaw (got ${plainYaw})`);
  assert.ok(mirrorYaw < -45, `mirrored spin turns opposite yaw (got ${mirrorYaw})`);
  const mid: number = end / 2;
  const l = plain.frame("horse", null, mid, "left").position;
  const r = plain.frame("horse", null, mid).position;
  assertNear(AutoMovieGeometryMath.hypot(l.x - r.x, l.y - r.y, l.z - r.z), 0, "trunk join continuity", 0.01);
});
