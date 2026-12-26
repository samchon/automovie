import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import type { IAutoMovieStagingStatement } from "@automovie/interface";
import { test } from "vitest";

import { animalHelpers } from "../../../internal/legged/animalHelpers";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeHorse } from "../../../internal/test/staging/placeHorse";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionAnimal } from "./AutoMovieMotionAnimal";

useStageCompiler();

const GROUND = onPart("ground", "top");
const TRUNK = onPart("horse", "trunk");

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
