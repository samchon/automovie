import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryTolerance } from "@automovie/geometry";
import assert from "node:assert/strict";
import type { IAutoMovieStagingStatement } from "@automovie/interface";
import { test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { sum } from "../../../internal/statement/sum";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { animalActLasts } from "../../../internal/test/staging/animalActLasts";
import { animalGait } from "../../../internal/test/staging/animalGait";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { traceActFailure } from "../../../internal/test/staging/traceActFailure";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionAnimal } from "./AutoMovieMotionAnimal";
import { AutoMovieMotionLegs } from "./AutoMovieMotionLegs";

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
  const [record] = JSON.parse(traceActFailure({
    ...played,
    report: { ...played.report, limits: [{
      limit: { type: "limit", body: "carrier", part: "trunk", field: "support", limit: { unit: "m", value: 0 } },
      answer: { worst: 0.25, part: null, interval: { start: 0, end: 0.5 },
        outcome: { type: "nearest", remains: { unit: "m", value: -0.01 }, against: [] } },
    }] },
  }));
  for (const { points } of record.supports) {
    assert.equal(points.length, 2);
    for (const point of points) {
      assert.equal(point.surface.type, "point");
      assert.equal(point.on.type, "link");
      const { x, y, z, w } = point.rotation;
      assertNear(AutoMovieGeometryMath.hypot(+x, +y, +z, +w), 1, "world contact rotation");
    }
  }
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

test("a lying animal rests on sternum and haunches until it stands", (): void => {
  const lie = flatten(AutoMovieMotionAnimal.does({ id: "lie", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "lie" }).statements);
  const liePlaces = lie.filter((statement) => statement.type === "goal" && statement.id.startsWith("trunkPlace"));
  assert.equal(liePlaces.length, AutoMovieMotionAnimal.ACTS.lie.beats.length);
  for (const [index, goal] of liePlaces.entries()) {
    assert.equal(goal.type, "goal");
    assert.equal(goal.aim.type, "frame");
    // Beats 0..5 lie/rise with `y: null` (open height decided by ground rests); the final `stands` beat returns to `STAND` (`y: held 0`).
    if (index < liePlaces.length - 1) assert.equal(goal.aim.hold?.y?.type, "open");
    else assert.deepEqual(goal.aim.hold?.y, { type: "held", value: sum({ value: 0, factor: 1.5 }) });
  }
  const restRelations = lie.filter((statement) => statement.type === "relation");
  assert.ok(restRelations.some((statement) => statement.type === "relation" && JSON.stringify(statement.b) === JSON.stringify(facing(onPart("horse", "sternum")))));
  assert.ok(restRelations.some((statement) => statement.type === "relation" && JSON.stringify(statement.b) === JSON.stringify(facing(onPart("horse", "haunches")))));

});

test("the seat leaves height to its support", () => {
  const sit = flatten(AutoMovieMotionAnimal.does({ id: "sit", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "sit" }).statements);
  const sitPlaces = sit.filter((statement) => statement.type === "goal" && statement.id.startsWith("trunkPlace"));
  assert.equal(sitPlaces.length, AutoMovieMotionAnimal.ACTS.sit.beats.length);
  for (const goal of sitPlaces) {
    assert.equal(goal.type, "goal");
    assert.equal(goal.aim.type, "frame");
    assert.equal(goal.aim.hold?.y?.type, "open");
  }
  const declared = flatten(AutoMovieMotionAnimal.does({
    id: "customOpen", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET,
    what: { openTrunk: true, beats: [{ name: "low", arrives: 0.5, trunk: { y: -0.1 } }] },
  }).statements);
  assert.ok(declared.some((statement) => statement.type === "goal" && statement.id === "trunkPlace0"), "declared openTrunk emits open-axis goals without scanning marks");
});

test("a leap tucks all four hooves under the moving trunk", () => {
  const leap = flatten(AutoMovieMotionAnimal.does({ id: "leap", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "leap" }).statements);
  const tuckedGoals = leap.filter((statement) => statement.type === "goal" && statement.aim.type === "frame" && statement.aim.in.type === "carried");
  assert.ok(tuckedGoals.length >= 4);

});

test("rearing pivots the trunk about the hind feet", () => {
  const rear = flatten(AutoMovieMotionAnimal.does({ id: "rear", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "rear" }).statements);
  const trunkPath = rear.find((statement) => statement.type === "path" && statement.id === "trunk");
  assert.ok(trunkPath?.type === "path" && trunkPath.course.type === "points");
  assert.equal(trunkPath.course.frame.type, "carried");
  assert.equal(trunkPath.course.in.type, "held");
});

test("a horse and a foal walk with the same stride, lift, sink and tolerance in trunk heights", () => {
  for (const size of [1.5, 0.6]) {
    const walk = AutoMovieMotionLegs.go({
      id: "walk", from: STAGE_START, body: "horse", trunk: TRUNK, passes: 2, ...animalGait("walk", size),
    });
    const { course, tolerance } = findStatement(walk, "way/goes", "path");
    assert.ok(course.type === "points");
    assertNear(numberOf(tolerance?.distance), 0.02 * size, "allowed departure", 1e-12);
    // Trunk sinks over the first quarter pass and holds steady height and speed across passes (O(1) waypoints: 0, 0.25, 0.5, far).
    assert.equal(course.points.length, 4);
    assertNear(numberOf(course.points[2]!.shift?.z), 0.5 * 1.1 * size, "half-pass stride", 1e-12);
    assertNear(numberOf(course.points[2]!.shift?.y), -0.03 * size, "sink", 1e-12);
    assertNear(numberOf(course.points[3]!.shift?.z), (2 + 0.75) * 1.1 * size, "total advance", 1e-12);
    assertNear(numberOf(course.points[3]!.shift?.y), -0.03 * size, "end sink", 1e-12);
    // The first full pass is inside the straight segment from half a pass to the last foot's finish.
    const half = course.points[2]!;
    const finish = course.points[3]!;
    assert.ok(half.at?.type === "between");
    const startPass = numberOf(half.at.share);
    const endPass = numberOf(half.at.of);
    assert.equal(startPass, 0.5);
    assert.equal(endPass, 2.75);
    const atFirstPass = (axis: "y" | "z"): number => {
      const start = numberOf(half.shift?.[axis]);
      return start + (numberOf(finish.shift?.[axis]) - start) * (1 - startPass) / (endPass - startPass);
    };
    assertNear(atFirstPass("z"), 1.1 * size, "first-pass stride", 1e-12);
    assertNear(atFirstPass("y"), -0.03 * size, "first-pass sink", 1e-12);
    const { members } = findStatement(walk, "way/steps/way/pass", "cycle");
    assert.equal(members.length, 4);
    for (const { statements } of members) {
      const stand = statements.find((one) => one.type === "relation");
      assert.ok(stand?.type === "relation");
      assertNear(numberOf(stand.begin?.clear), 0.08 * size, "lift before landing", 1e-12);
      assertNear(numberOf(stand.end?.clear), 0.08 * size, "lift after release", 1e-12);
    }
  }
});

test("AutoMovieMotionAnimal.does spin steps all four feet with positive contact spans and closing symmetry", (): void => {
  const spin = AutoMovieMotionAnimal.does({
    id: "spin", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND,
    size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "spin",
  });
  const second = secondsOf(spin, "way/feet/way");
  const relations = flatten(spin.statements).filter((one) => one.type === "relation");
  const clock = secondsOf(spin);
  const yaws = [11.25, 33.75, 56.25, 78.75, 90];
  const span = relations.map(({ during }) => ({
    start: second(during.from), end: during.to ? second(during.to) : Infinity,
  }));
  let before = 0;
  for (const { name, trunk } of AutoMovieMotionAnimal.ACTS.spin.beats) {
    const after = clock(name);
    const middle = (before + after) / 2;
    const standing = span.filter(({ start, end }) => start <= middle && middle < end);
    assert.ok(standing.length >= 3, name);
    if (trunk) {
      const index = Number(name.slice(4));
      assertNear(after, 0.35 * index, name);
      assert.equal(trunk.yaw, yaws[index - 1]);
    }
    before = after;
  }
  for (let index = 1; index <= 5; ++index) assertNear(clock("step" + index), index * 0.35, "step");
  for (const foot of AutoMovieMotionAnimal.FEET) {
    const footContacts = relations.filter((statement) =>
      statement.type === "relation" && JSON.stringify(statement.b) === JSON.stringify(facing(onPart("horse", foot))));
    assert.ok(footContacts.length >= 3, `spin emitted fewer than 3 contacts for ${foot}`);
    for (const { during } of footContacts)
      if (during.to) assert.ok(second(during.to) > second(during.from), `${foot} has a non-positive stand`);
    const last = footContacts.at(-1)!;
    assert.equal(last.during.to ?? null, null);
    assert.ok(last.a.type === "carried" && last.a.frame.type === "carried" && last.a.frame.to.type === "offset");
    const yaw = last.a.frame.to.by.rotation.turns?.find(({ axis }) => axis === "y");
    assert.equal(numberOf(yaw?.degrees), 90, `${foot} closes at a quarter turn`);
  }
});

test("a rhythm of joints is one wave from the begin of the act to its end, which no key of a joint unrolls", (): void => {
  const act = AutoMovieMotionAnimal.does({
    id: "wags", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET,
    what: { beats: [{ name: "ready", arrives: 0.4 }, { name: "calm", arrives: 1 }], swings: { joints: { "tail.abduction": 40, jaw: -8 }, period: 0.25, ramp: 0.1 } },
  });
  assert.equal(flatten(act.statements).some(({ type }) => type === "keys"), false);
  const wave = findStatement(act, "way/swings/way/lies", "addition");
  assert.deepEqual(wave.on, [
    { type: "coordinate", coordinate: { body: "horse", of: "tail", axis: "abduction" }, factor: 40 },
    { type: "coordinate", coordinate: { body: "horse", of: "jaw" }, factor: -8 },
  ]);
  assert.deepEqual(wave.law, { type: "wave", period: 0.25, sines: [{ amplitude: 1, phase: 0 }] });
  assert.equal(wave.ramp, 0.1);
  const bounds = (name: string) => findStatement(act, `way/swings/${name}`, "instant").bounds?.at(-1)?.after;
  assert.deepEqual([bounds("begin"), bounds("end")], [{ type: "instant", id: "@Animal/begin" }, { type: "instant", id: "@Animal/end" }]);
});

test("a spin begins and ends at rest, so its first and last turns are the smallest", (): void => {
  assert.deepEqual(AutoMovieMotionAnimal.ACTS.spin.over, ["leftHind", "rightHind"]);
  const act = AutoMovieMotionAnimal.does({
    id: "spin", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND,
    size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "spin",
  });
  const { course } = findStatement(act, "way/trunk", "path");
  assert.ok(course.type === "points" && course.attitude.type === "keyed");
  const yaws = course.attitude.keys.map(({ rotation }) =>
    numberOf(rotation.turns?.find(({ axis }) => axis === "y")?.degrees ?? 0));
  const turns = yaws.slice(1).map((yaw, index) => yaw - yaws[index]!);
  assert.equal(turns.reduce((all, one) => all + one, 0), 90);
  const between = Math.min(...turns.slice(1, -1));
  for (const turn of [turns[0]!, turns.at(-1)!]) assert.ok(turn > 0 && turn <= between / 2, JSON.stringify(turns));
});

test.each([[1, undefined], [-1, "mirror"]] as const)("a spin steps round by a quarter to its side (%d) and lands each beat at its moment without a jump", (side, symmetry): void => {
  const walker = placeWalker({ id: "horse", legs: 4, height: 0.52, speed: 0 });
  const { rig } = walker;
  assert.ok(rig.type === "rig");
  // The legs of a walker stand in pairs from the front, the left one first.
  const named = (id: string): string => (id.startsWith("foot") ? AutoMovieMotionAnimal.FEET[Number(id.slice(4))]! : id);
  const legs = ["thigh", "shank", "hip", "knee"].flatMap((part) => [[`${part}0`, `${part}1`], [`${part}2`, `${part}3`]] as const);
  const horse = {
    ...walker,
    rig: {
      ...rig, sites: rig.sites!.map((site) => ({ ...site, id: named(site.id) })),
      symmetries: [{
        id: "mirror", map: { type: "mirror" as const, point: ORIGIN, normal: { x: 1, y: 0, z: 0 } },
        parts: [...legs, ["leftFore", "rightFore"], ["leftHind", "rightHind"]].flatMap(([a, b]) => [{ from: a!, to: b! }, { from: b!, to: a! }]),
        values: [0, 1, 2, 3].map((leg) => ({ coordinate: { of: `hip${leg}`, axis: "spread" }, factor: -1, offset: 0 })),
      }],
    },
  };
  const played = playActs({
    seconds: animalActLasts("spin") + 0.4,
    bodies: [placeBox({ id: "ground", half: { x: 2, y: 0.5, z: 2 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }), horse],
    statements: [AutoMovieMotionAnimal.does({
      id: "spins", from: STAGE_START, body: "horse", trunk: onPart("horse"), ground: GROUND, size: 0.52, feet: AutoMovieMotionAnimal.FEET, what: "spin",
      ...(symmetry === undefined ? {} : { symmetry }),
    })],
  }, (failed) => JSON.stringify(AutoMovieMotionAnimal.ACTS.spin.beats.map(({ name }) => {
    const second = failed.second(`spins/${name}`);
    const pose = failed.pose("horse", second, "left");
    const [left, right] = ["leftHind", "rightHind"].map((id) => pose(id).position);
    const body = failed.motion.bodies.find((one) => one.id === "horse")!;
    const hips = body.rig.coordinates.flatMap(({ of, axis }, index) => {
      if (axis !== "spread") return [];
      const curve = failed.motion.curves[body.coordinates[index]!];
      if (!curve) return [];
      const cut = curve.times.findIndex((time) => time >= second);
      if (cut < 0) return [];
      const start = Math.max(0, cut - 2);
      return [{ of, times: Array.from(curve.times.subarray(start, cut + 3)),
        cubics: Array.from(curve.coefficients.subarray(4 * start, 4 * (cut + 2))) }];
    });
    return { name, second, hips, trunk: pose(null), hindMidpoint: {
      x: (left!.x + right!.x) / 2, z: (left!.z + right!.z) / 2,
    }, feet: AutoMovieMotionAnimal.FEET.map((site) => pose(site).position) };
  })));
  const beats = AutoMovieMotionAnimal.ACTS.spin.beats.map(({ name }) => played.second(`spins/${name}`));
  const end = played.second("spins/end");
  for (let index = 1; index <= 5; ++index)
    assertNear(played.second("spins/step" + index), index * 0.35, "original trunk beat");
  assert.ok(end > 0.5, "the turn lasts through its beats");
  assertNear(beats.at(-1)!, end, "the last step ends the turn");
  const left = played.frame("horse", null, end / 2, "left").position;
  const right = played.frame("horse", null, end / 2).position;
  assertNear(AutoMovieGeometryMath.hypot(left.x - right.x, left.y - right.y, left.z - right.z), 0, "trunk halfway through the turn");
  for (const [index, second] of beats.entries()) {
    assert.ok(second > (beats[index - 1] ?? 0), `beat ${index}`);
    const [a, b] = [played.frame("horse", null, second, "left").position, played.frame("horse", null, second).position];
    assertNear(AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y, a.z - b.z), 0, `trunk at beat ${index}`);
  }
  const { rotation } = played.frame("horse", null, beats.at(-1)!);
  const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply(
    played.frame("horse", null, end).rotation, AutoMovieGeometryQuaternion.inverse(played.frame("horse", null, 0).rotation),
  );
  const yaw = AutoMovieGeometryMath.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)) * 180 / Math.PI;
  assert.ok(side * yaw > 45, `turn from the initial direction: ${yaw}`);
  assertNear((2 * AutoMovieGeometryMath.atan2(rotation.y, rotation.w) * 180) / Math.PI, 90 * side, "a quarter to its side", 4);
});

test("an act through a symmetry of the body goes to the other side with the other limb", (): void => {
  const limb = (side: "left" | "right", x: number) => ({
    link: { id: `${side}Bar`, mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] },
    joint: {
      id: side, parent: "trunk", child: `${side}Bar`, frame: { position: { ...ORIGIN, x }, rotation: LEVEL },
      motion: { type: "axes" as const, axes: [{ id: "a", motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] },
    },
  });
  const [left, right] = [limb("left", 0.1), limb("right", -0.1)];
  const twin = {
    id: "twin", start: { in: { type: "world" as const }, place: { position: ORIGIN, rotation: LEVEL } },
    rig: {
      type: "rig" as const, id: "twin",
      links: [{ id: "trunk", mass: { mass: 1, centre: ORIGIN, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN }, solids: [] }, left.link, right.link],
      joints: [left.joint, right.joint],
      symmetries: [{
        id: "mirror", map: { type: "mirror" as const, point: ORIGIN, normal: { x: 1, y: 0, z: 0 } },
        parts: [{ from: "leftBar", to: "rightBar" }, { from: "rightBar", to: "leftBar" }, { from: "left", to: "right" }, { from: "right", to: "left" }],
        values: [{ coordinate: { of: "left" }, factor: -1, offset: 0 }, { coordinate: { of: "right" }, factor: -1, offset: 0 }],
      }],
    },
  };
  const end = (symmetry?: string) => {
    const played = playActs({
      seconds: 1, gravity: 0, bodies: [twin],
      statements: [AutoMovieMotionAnimal.does({
        id: "turns", from: STAGE_START, body: "twin", trunk: onPart("twin"), ground: { type: "world" }, size: 0.5, feet: [],
        what: { beats: [{ name: "done", arrives: 0.8, trunk: { x: 0.2, z: 0.4, yaw: 30 }, bends: { left: 25 } }] },
        ...(symmetry === undefined ? {} : { symmetry }),
      })],
    });
    const { position, rotation } = played.frame("twin", null, 0.8);
    return { position, rotation, turned: rotation.y / rotation.w, left: played.value("twin", "left", 0.8), right: played.value("twin", "right", 0.8) };
  };
  // A turn by 30 degrees about +Y has the sine and the cosine of 15 degrees in its quaternion.
  const half = 2 - Math.sqrt(3);
  for (const [side, answer] of [[1, end()], [-1, end("mirror")]] as const) {
    // The declared body length is 0.5 m. Measure the composed displacement
    // and full turn as well as the two tighter coordinate constraints.
    assert.ok(AutoMovieGeometryTolerance.withinPosition(answer.position, { x: side * 0.1, y: 0, z: 0.2 }, 0.5));
    assert.ok(AutoMovieGeometryTolerance.withinRotation(answer.rotation, { x: 0, y: side * half, z: 0, w: 1 }));
    assertNear(answer.position.x, side * 0.1, `aside ${side}`);
    assertNear(answer.position.z, 0.2, `ahead ${side}`);
    assertNear(answer.turned, side * half, `turn ${side}`);
    assertNear(answer.left, side === 1 ? 25 : 0, `left ${side}`, 0.6);
    assertNear(answer.right, side === 1 ? 0 : -25, `right ${side}`, 0.6);
  }
});
