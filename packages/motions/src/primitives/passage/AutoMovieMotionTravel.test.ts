import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieNumberDrawn, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, expectTypeOf, test } from "vitest";

import { goesWay } from "../../executable/cases/staged/goesWay";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { bounded } from "../../internal/statement/bounded";
import { during } from "../../internal/statement/during";
import { onPart } from "../../internal/statement/onPart";
import { stated } from "../../internal/statement/stated";
import { sum } from "../../internal/statement/sum";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertEventOrder } from "../../internal/test/staging/assertEventOrder";
import { assertMissed } from "../../internal/test/staging/assertMissed";
import { assertNear } from "../../internal/test/staging/assertNear";
import { assertRelationGap } from "../../internal/test/staging/assertRelationGap";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { drawnAbout } from "../../internal/test/staging/drawnAbout";
import { findStatement } from "../../internal/test/staging/findStatement";
import { placeBox } from "../../internal/test/staging/placeBox";
import { playActs } from "../../internal/test/staging/playActs";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { withStageCompiler } from "../../internal/test/staging/withStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionVariation } from "../variation/AutoMovieMotionVariation";
import { AutoMovieMotionTravel } from "./AutoMovieMotionTravel";

useStageCompiler();

const STILL = { x: 0, y: 0, z: 0, w: 1 };

/** A travelling body with a spinning rotor, a keyed flap, and two beating wings. */
const CRAFT: IAutoMovieRig = {
  type: "rig", id: "craft",
  links: [
    { id: "hull", mass: { mass: 2, centre: ORIGIN, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: ORIGIN }, solids: [] },
    ...["rotor", "flap", "wingA", "wingB"].map((id) => ({
      id, mass: { mass: 0.1, centre: ORIGIN, moments: { x: 1e-3, y: 1e-3, z: 1e-3 }, products: ORIGIN }, solids: [],
    })),
  ],
  joints: [
    {
      id: "rotor", parent: "hull", child: "rotor", frame: { position: ORIGIN, rotation: STILL },
      motion: { type: "axes", axes: [{ id: "spin", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -720, most: 720 }, rest: 0 }] },
    },
    {
      id: "flap", parent: "hull", child: "flap", frame: { position: ORIGIN, rotation: STILL },
      motion: { type: "axes", axes: [{ id: "pitch", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -60, most: 60 }, rest: 0 }] },
    },
    ...["wingA", "wingB"].map((id) => ({
      id, parent: "hull", child: id, frame: { position: ORIGIN, rotation: STILL },
      motion: { type: "axes" as const, axes: [{ id: "beat", motion: "turn" as const, direction: { x: 0, y: 0, z: 1 }, range: { least: -60, most: 60 }, rest: 0 }] },
    })),
  ],
};

/** A wheeled cart: a chassis carrying a 10 cm wheel whose tread rolls about its X axis. */
const CART: IAutoMovieRig = {
  type: "rig", id: "cart",
  materials: [{ id: "rubber", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
  links: [
    { id: "chassis", mass: { mass: 1, centre: ORIGIN, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN }, solids: [] },
    {
      id: "rim", mass: { mass: 2, centre: ORIGIN, moments: { x: 0.008, y: 0.008, z: 0.008 }, products: ORIGIN },
      solids: [{ kind: "sphere", id: "tread", material: "rubber", radius: 0.1, transform: { position: ORIGIN, rotation: STILL } }],
    },
  ],
  joints: [{
    id: "axle", parent: "chassis", child: "rim", frame: { position: ORIGIN, rotation: STILL },
    motion: { type: "axes", axes: [{ id: "spin", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -720, most: 720 }, rest: 0 }] },
  }],
  sites: [{
    id: "roll", material: "rubber", rolls: { x: 1, y: 0, z: 0 }, surface: { type: "solid", solid: "tread" },
    on: { type: "link", id: "rim", frame: { position: ORIGIN, rotation: STILL } },
  }],
};

const degreesOf = (radians: number): number => radians * 180 / Math.PI;

const GROUND = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });

describe("Bodies that travel, follow and are towed", (): void => {
  test.each([8, 16])("Distinguish single travel marks and avoid repeated identical keyed turns, %i places", (size) => {
    const base = { id: "glide", body: "craft", frame: onPart("craft"), from: STAGE_START, lasts: null, faces: "keyed" } as const;
    const speed = { ...ORIGIN, z: 1 };
    const mark = (i: number) => ({ at: i, z: i, yaw: 11, pitch: 17, roll: -23, velocity: speed });
    const tail = Array.from({ length: size - 3 }, (_, i) => mark(i + 2));
    const check = (last: AutoMovieMotionTravel.IMark) => {
      const act = AutoMovieMotionTravel.go({ ...base, marks: [mark(0), mark(1), ...tail, last] });
      const { course } = findStatement(act, "way/goes", "path");
      assert.ok(course.type === "points" && course.attitude.type === "keyed");
      assert.equal(course.points.length, size);
      assert.deepEqual(course.points.map(({ velocity }) => velocity), Array.from({ length: size }, () => speed));
      assert.deepEqual(course.points.map(({ shift }) => shift?.z), Array.from({ length: size }, (_, i) => i));
      return course.attitude.keys;
    };
    const end = mark(size - 1);
    const constant = check(end);
    const edited = check({ ...end, roll: 17 });
    const restored = check(end);
    assert.deepEqual(restored, constant);
    assert.equal(edited.at(-1)!.rotation.turns?.at(-1)?.degrees, 17);
    const Q = AutoMovieGeometryQuaternion;
    const expected = Q.multiply(rotatedBy("y", 11), Q.multiply(rotatedBy("x", -17), rotatedBy("z", -23)));
    const played = playActs({
      bodies: [placeBox({ id: "craft", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: ORIGIN })],
      gravity: 0,
      seconds: size - 1,
      statements: [AutoMovieMotionTravel.go({ ...base, marks: [mark(0), mark(1), ...tail, end] })],
    });
    for (let step = 0; step <= 2 * (size - 1); ++step)
      for (const side of ["left", "right"] as const) {
        const point = played.frame("craft", null, step / 2, side);
        assertNear(distanceOf(point.position, { ...ORIGIN, z: step / 2 }), 0, "travels at the keyed speed");
        assertNear(Q.angle(point.rotation, expected), 0, "fixed keyed attitude", 0.5 * Q.DEG2RAD);
      }
    assert.deepEqual([constant.length, edited.length, restored.length], [1, size, 1]);
  });

  test.each([8, 16])("signed oblique shifts survive all %i travel marks and an independent end velocity", (size) => {
    const speed = { x: -0.3, y: -0.4, z: 1 };
    const mark = (i: number) => ({
      at: i, z: i,
      along: { direction: { x: 3, y: 4, z: 0 }, distance: -0.5 * i },
      ...(i === size - 1 ? { velocity: speed } : {}),
    });
    const travel = AutoMovieMotionTravel.go({
      id: "moves", body: "craft", frame: onPart("craft"), from: STAGE_START, lasts: null, faces: "keyed",
      marks: [mark(0), mark(1), ...Array.from({ length: size - 2 }, (_, i) => mark(i + 2))],
    });
    const { course } = findStatement(travel, "way/goes", "path");
    assert.ok(course.type === "points");
    assert.deepEqual(course.points.map(({ shift }) => shift?.along), Array.from({ length: size }, (_, i) => mark(i).along));
    assert.deepEqual(course.points.at(-1)?.velocity, speed);
    const played = playActs({
      bodies: [placeBox({ id: "craft", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: ORIGIN })],
      gravity: 0, seconds: size - 1, statements: [travel],
    });
    for (let i = 0; i < size; ++i)
      assertNear(distanceOf(played.frame("craft", null, i).position, { x: i * speed.x, y: i * speed.y, z: i }), 0, "point at signed offset");
  });

  test.each([8, 16])("a level way uses one attitude for %i positions and preserves a distinct final turn or draw", (size) => {
    const mark = (at: number) => ({ at, place: { ...ORIGIN, z: at }, speed: 1 });
    const check = (last: goesWay.IMark) => {
      const { course } = goesWay("craft", { type: "world" }, [
        mark(0), mark(1), ...Array.from({ length: size - 3 }, (_, i) => mark(i + 2)), last,
      ]);
      assert.ok(course.type === "points" && course.attitude.type === "keyed");
      assert.equal(course.points.length, size);
      for (const point of course.points) assert.deepEqual(point.velocity, { ...ORIGIN, z: 1 });
      if (last.turned !== undefined) assert.deepEqual(course.attitude.keys.at(-1)!.rotation, last.turned);
      return course.attitude.keys.length;
    };
    const end = mark(size - 1);
    const draw = { type: "drawn", law: "even", mean: 0, deviation: 16, per: "occurrence", key: "roll" } as const;
    const roll = (degrees: number | IAutoMovieNumberDrawn) => ({
      ...end, turned: { ...STILL, turns: [{ axis: "z" as const, degrees }] },
    });
    assert.deepEqual([check(end), check(roll(15)), check(roll(draw)), check(end)], [1, size, size, 1]);
  });

  test.each([8, 16])("a single mark with no stated end holds the body against gravity for %i samples", (count) => {
    const body = placeBox({ id: "craft", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { ...ORIGIN, y: 1 } });
    const act = AutoMovieMotionTravel.go({
      id: "stays", body: body.id, frame: onPart(body.id), from: STAGE_START, lasts: null, faces: "keyed", marks: [{ at: 0 }],
    });
    const played = playActs({ bodies: [body], seconds: 1, statements: [act] });
    for (let i = 1; i <= count; ++i)
      assertNear(distanceOf(played.frame("craft", null, i / count).position, { ...ORIGIN, y: 1 }), 0, "holds its place");
    assert.equal(findStatement(act, "way/goes", "path").during.to, null);
    assertNear(played.second("stays/end"), 1, "end of the staging");
    type Marks = AutoMovieMotionTravel.IGo["marks"];
    expectTypeOf<readonly [{ at: 1 }]>().not.toExtend<Marks>();
    expectTypeOf<readonly [{ at: 0; velocity: typeof ORIGIN }]>().not.toExtend<Marks>();
    expectTypeOf<readonly [{ at: 0 }]>().toExtend<Marks>();
  });

  test.each([false, true])("turns and keys select different axes on the same joint (swapped %s)", (swapped) => {
    const rig: IAutoMovieRig = {
      ...CRAFT,
      joints: CRAFT.joints!.map((joint) => joint.id === "rotor" ? {
        ...joint, motion: { type: "axes", axes: [
          { id: "tilt", motion: "turn", direction: { ...ORIGIN, x: 1 }, range: { least: -180, most: 180 }, rest: 0 },
          { id: "spin", motion: "turn", direction: { ...ORIGIN, y: 1 }, range: { least: -180, most: 180 }, rest: 0 },
        ] },
      } : joint),
    };
    const turns = swapped ? "tilt" : "spin";
    const keyed = swapped ? "spin" : "tilt";
    const drive = (select: boolean) => AutoMovieMotionTravel.go({
      id: "drives", from: STAGE_START, body: "craft", frame: onPart("craft"),
      marks: [{ at: 0 }], faces: "keyed", lasts: 2,
      turns: [{ joint: select ? { of: "rotor", axis: turns } : { of: "rotor" }, rate: 45 }],
      keys: [{ joint: select ? { of: "rotor", axis: keyed } : { of: "rotor" }, pace: { type: "eased" }, values: [[0, 0], [1, -30], [2, 0]] }],
    });
    const stage = {
      gravity: 0, seconds: 2,
      bodies: [{ id: "craft", rig, start: { in: { type: "world" as const }, place: { position: ORIGIN, rotation: STILL } } }],
    };
    if (!swapped) {
      const omitted = drawActs({ ...stage, statements: [drive(false)] });
      assert.deepEqual(omitted.errors.filter(({ kind }) => kind === "reference").map(({ path }) => path.split("].").at(-1)), [
        "course.coordinate.axis", "axis", "axis", "axis",
      ]);
    }
    const played = playActs({ ...stage, statements: [drive(true)] });
    for (const second of [0.5, 1, 1.5, 2]) {
      assertNear(played.value("craft", "rotor", second, turns), 45 * second, "selected rate axis", 0.5);
      assertNear(played.value("craft", "rotor", second, keyed), -30 * (1 - Math.abs(second - 1)), "selected keyed axis", 0.5);
    }
    assert.throws(() => played.value("craft", "rotor", 1), /2 coordinates/);
  });

  test("the keyed hull tilts on all three axes while the other hull follows its diagonal", () => {
    const bodies = ["marked", "along"].map((id, i) => placeBox({
      id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { ...ORIGIN, x: 4 * i },
    }));
    const played = playActs({
      bodies, gravity: 0, seconds: 2,
      statements: bodies.map(({ id }) => AutoMovieMotionTravel.go({
        id: id + " travels", body: id, frame: onPart(id), from: STAGE_START, lasts: null,
        marks: [{ at: 0 }, { at: 1, x: 3, z: 4, yaw: 41, pitch: 17, roll: -23 }, { at: 2, x: 6, z: 8 }],
        faces: id === "marked" ? "keyed" : "along",
      })),
    });
    const Q = AutoMovieGeometryQuaternion;
    const expected = Q.multiply(rotatedBy("y", 41), Q.multiply(rotatedBy("x", -17), rotatedBy("z", -23)));
    assertNear(Q.angle(played.frame("marked", null, 1).rotation, expected), 0, "yaw, pitch and roll", 0.5 * Q.DEG2RAD);
    for (const second of [0.5, 1, 1.5]) {
      const ahead = Q.rotateVector(played.frame("along", null, second).rotation, { ...ORIGIN, z: 1 });
      assertNear(distanceOf(ahead, { x: 0.6, y: 0, z: 0.8 }), 0, "diagonal heading", 0.5 * Q.DEG2RAD);
    }
  });

  test.each([
    { locked: true, guided: false },
    { locked: false, guided: true },
    { locked: true, guided: true },
  ])("the hitch turns the sledge unless it can pivot on its guide ($locked, $guided)", ({ locked, guided }) => {
    const { played, errors } = drawActs({
      gravity: 0, seconds: 2,
      bodies: ["tractor", "sledge"].map((id, i) => placeBox({
        id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { ...ORIGIN, z: 0.5 * (1 - i) },
      })),
      statements: [
        AutoMovieMotionTravel.go({
          id: "turns", body: "tractor", from: STAGE_START, frame: onPart("tractor"), lasts: null,
          marks: [{ at: 0 }, { at: 1, x: 0.3, z: 0.4, yaw: 36 }, { at: 2, x: 0.6, z: 0.8 }], faces: "keyed",
        }),
        AutoMovieMotionTravel.tow({
          id: "draws", from: STAGE_START, lasts: null, at: onPart("sledge"),
          by: { type: "offset", from: onPart("tractor"), by: { position: { ...ORIGIN, z: -0.5 }, rotation: STILL } },
          hold: { turnY: locked ? bounded(0) : { type: "open" } },
        }),
        ...(guided ? [AutoMovieMotionContact.hold({
          id: "guide", from: STAGE_START, lasts: null, a: worldAt(ORIGIN), b: onPart("sledge"), stance: UNSTATED,
          hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" } },
        })] : []),
      ],
    });
    if (locked && guided) {
      assert.ok(errors.some(({ reason }) => reason.includes("turnY") && (reason.includes("guide/") || reason.includes("draws/"))), JSON.stringify(errors.map(({ reason }) => reason)));
      return;
    }
    assert.deepEqual(errors.map(({ reason }) => reason), []);
    const sledge = played.frame("sledge", null, 1);
    const Q = AutoMovieGeometryQuaternion;
    const heading = rotatedBy("y", 36);
    const hitch = Q.rotateVector(heading, { ...ORIGIN, z: -0.5 });
    assertNear(distanceOf(sledge.position, { x: 0.3 + hitch.x, y: 0, z: 0.9 + hitch.z }), 0, "turning hitch", 0.001);
    assertNear(Q.angle(sledge.rotation, locked ? heading : STILL), 0, "sledge yaw", 0.5 * Q.DEG2RAD);
  });

  test.each([true, false])("a fixed follower stays 30 mm aside only when the hold allows it (%s)", (room) => {
    const result = drawActs({
      gravity: 0, seconds: 1,
      bodies: [placeBox({ id: "fixed", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { ...ORIGIN, x: 0.53 } })],
      statements: [AutoMovieMotionTravel.follow({
        id: "tracks", from: STAGE_START, lasts: 1, leader: worldAt(ORIGIN),
        members: [{ frame: onPart("fixed"), aside: { x: 0.5 }, later: 0, hold: { x: bounded(room ? 0.05 : 0) } }],
      })],
    });
    assertNear(result.played.frame("fixed", null, 0.5).position.x, 0.53, "fixed follower", 0.001);
    const path = "tracks/way/follows0";
    if (room) {
      assert.deepEqual(result.errors, []);
      const entry = result.played.report.statements.find(({ statement }) => statement.path.join("/") === path);
      assert.ok(entry && entry.answers.length > 0 && entry.answers.every(({ outcome }) => outcome.type === "met"));
    } else {
      assert.ok(result.errors.some(({ reason }) => reason.includes("tracks/") && reason.includes("0.03")));
      assertRelationGap(result.played, [path],
        () => ({ position: { ...ORIGIN, x: 0.5 }, rotation: STILL }),
        (time, _, side) => result.played.frame("fixed", null, time, side).position, result.errors);
    }
  });

  test.each([0.001, 0.005])("travel judges the same fixed 4 mm miss at %s m", (distance) => {
    const result = drawActs({
      seconds: 1, gravity: 0,
      // The flap can turn about its pivot. Its origin cannot translate
      // relative to the hull, even when a path leads that joint.
      bodies: [{ id: "fixed", rig: CRAFT, fixed: true, start: {
        in: { type: "world" }, place: { position: ORIGIN, rotation: STILL },
      } }],
      statements: [AutoMovieMotionTravel.go({
        id: "moves", body: "fixed", frame: onPart("fixed", "flap"), from: STAGE_START, lasts: null,
        marks: [{ at: 0 }, { at: 1, z: 0.004 }], faces: "keyed", tolerance: { distance, angle: 0.5 },
      })],
    });
    assertNear(result.played.frame("fixed", "flap", 1).position.z, 0, "pinned throughout", 1e-10);
    if (distance > 0.004) assert.deepEqual(result.errors, []);
    else assert.ok(result.errors.some(({ reason }) => reason.includes("moves/way/goes") && reason.includes("0.004")), JSON.stringify(result.errors.map(({ reason }) => reason)));
  });

  test.each([8, 16])("share the departure of %i treads while retaining their named contacts", (count) => {
    const treads = Array.from({ length: count }, (_, i) => onPart("cart", `tread${i}`));
    const follows = AutoMovieMotionTravel.follow({
      id: "trip", from: STAGE_START, until: at("stop"), leader: onPart("leader"), lasts: at("signal"),
      members: [{ frame: onPart("cart"), later: 0, aside: { x: 0 }, rolls: { on: onPart("ground", "top"), treads } }],
    });
    const starts = treads.map((tread, i) => {
      const path = `way/rolls0-${i}`;
      const relation = findStatement(follows, path + "/way/rolls", "relation");
      assert.deepEqual(relation.b, tread);
      assert.deepEqual(findStatement(follows, path + "/end", "instant").bounds?.[1]?.after, at("@Travel/end"));
      return findStatement(follows, path + "/begin", "instant").bounds?.[0]?.after;
    });
    assert.deepEqual(starts[0], at("@Travel/begin"));
    assert.equal(new Set(starts).size, 1);
  });

  test("each tread ends with its own act, even if the last mark or a named instant sets the end", () => {
    const rolls = { on: onPart("ground", "top"), treads: [onPart("cart", "roll"), onPart("trailer", "roll")] };
    const start = { id: "trip", from: STAGE_START, until: at("stop") };
    const frame = onPart("cart");
    const leader = onPart("leader");
    const members: AutoMovieMotionTravel.IFollow["members"] = [{ frame, later: 0, aside: { x: 0 }, rolls }];
    for (const lasts of [null, 1.5, at("signal")]) {
      const travel = AutoMovieMotionTravel.go({
        ...start, frame, body: "cart", marks: [{ at: 0 }, { at: 1, z: 1 }], faces: "keyed",
        rolls, lasts: typeof lasts === "number" ? lasts : null,
      });
      const follow = AutoMovieMotionTravel.follow({ ...start, leader, members, lasts });
      const tow = AutoMovieMotionTravel.tow({ ...start, by: leader, at: frame, rolls, lasts });
      for (const group of [travel, follow, tow]) {
        assert.deepEqual(findStatement(group, "way", "group").until, at("stop"));
        for (const index of [0, 1]) {
          const path = `way/rolls0-${index}`;
          const relation = findStatement(group, path + "/way/rolls", "relation");
          assert.ok(relation.during.type === "interval");
          if (group !== travel && lasts === null) assert.equal(relation.during.to, null);
          else {
            assert.deepEqual(relation.during.to, at("@Contact/end"));
            const end = findStatement(group, path + "/end", "instant");
            assert.deepEqual(end.bounds?.[1], { after: at("@Travel/end"), least: 0, most: 0 });
          }
        }
      }
    }
  });

  test.each([
    { lasts: 0.5, cancel: 0.75 },
    { lasts: 0.75, cancel: 0.5 },
    { lasts: null, cancel: 0.5 },
  ])("a rolling tow releases the cart for a lift (lasts $lasts, cancellation $cancel)", ({ lasts, cancel }) => {
    const cart = onPart("cart");
    const played = playActs({
      gravity: 0, seconds: 1.5,
      bodies: [GROUND, { id: "cart", rig: CART, start: {
        in: { type: "world" }, place: { position: { x: 0, y: 0.1, z: 0 }, rotation: STILL },
      } }],
      statements: [
        AutoMovieMotionTravel.tow({
          id: "tow", from: STAGE_START, lasts: lasts === null ? null : at("start", lasts), until: at("start", cancel),
          by: worldAt({ x: 0, y: 0.1, z: 0 }), at: cart,
          rolls: { on: onPart("ground", "top"), treads: [onPart("cart", "roll")] },
        }),
        AutoMovieMotionContact.hold({
          id: "lift", from: at("start", 0.5), arrives: at("start", 1), lasts: null,
          a: worldAt({ x: 0, y: 0.4, z: 0 }), b: cart, stance: UNSTATED,
        }),
      ],
    });
    const tread = played.motion.relations.findIndex(({ statement }) => statement.path.at(-1) === "rolls");
    assert.ok(tread >= 0);
    assertNear(played.motion.relations[tread]!.interval.end, 0.5, "first of end and cancellation", 1e-9);
    assert.ok(played.reader.read({ second: 0.5, side: "left" }).relations.includes(tread));
    assert.ok(!played.reader.read({ second: 0.5, side: "right" }).relations.includes(tread));
    assertNear(played.frame("cart", null, 1.25).position.y, 0.4, "lifted after the tow");
  });

  test("go moves along marks with tolerance, lasts: null, turns, keyed joints, beating waves", (): void => {
    const played = playActs({
      seconds: 2.2,
      gravity: 0,
      bodies: [{ id: "craft", rig: CRAFT, start: { in: { type: "world" }, place: { position: { x: 0, y: 1, z: 0 }, rotation: STILL } } }],
      statements: [AutoMovieMotionTravel.go({
        id: "flies", from: STAGE_START, body: "craft", frame: onPart("craft"),
        marks: [{ at: 0 }, { at: 1, z: 1 }, { at: 2, z: 2 }],
        faces: "along",
        tolerance: { distance: 0.01, angle: 1 },
        turns: [{ joint: { of: "rotor", axis: "spin" }, rate: 90, ramp: 0.5 }],
        keys: [{ joint: { of: "flap", axis: "pitch" }, pace: { type: "eased" }, values: [[0, 0], [1, 30], [2, 0]] }],
        beats: [{ joints: [{ of: "wingA", size: 20 }, { of: "wingB", size: 20 }], period: 0.4, trails: 0.1, ahead: 0.25, ramp: 0.1, from: 0.2, to: 1.8 }],
        lasts: null,
      })],
    });
    assertNear(played.second("flies/end"), 2, "lasts: null ends at last mark");
    assertNear(distanceOf(played.frame("craft", null, 2).position, { x: 0, y: 1, z: 2 }), 0, "arrives at final mark", 0.011);
    // Half of each ramp is lost on 2 s at 90 degrees per second, and at full speed there is none to lose.
    assertNear(played.value("craft", "rotor", 2), 135, "rotor turned and came to rest", 1.5);
    assertNear(played.value("craft", "rotor", 1.4) - played.value("craft", "rotor", 0.6), 72, "rotor at its rate", 1.5);
    assertNear(played.value("craft", "rotor", 2.2), 135, "rotor stays at rest", 1.5);
    assertNear(played.value("craft", "flap", 1), 30, "keyed flap reached peak", 1);
    // One quarter of an eased rise is near a tenth of its travel. A
    // straight ramp would already have passed seven degrees.
    assertNear(played.value("craft", "flap", 0.25, "pitch"), 3.10546875, "eased flap", 0.12);
    assertNear(played.value("craft", "wingA", 0.25, "beat"), 10 * Math.SQRT1_2, "half the beat ramp", 0.5);
    // With trails = 0.1 s (quarter period of 0.4 s) and ahead = 0.25, wingA and wingB are shifted in phase inside [0.2, 1.8].
    assert.ok(Math.abs(played.value("craft", "wingA", 0.5) - played.value("craft", "wingB", 0.5)) > 5, "trails offsets wing beats");
    assertNear(played.value("craft", "wingA", 0.1), 0, "before beat from", 0.5);
    assertNear(played.value("craft", "wingA", 1.9), 0, "after beat to", 0.5);
    for (const second of [0.2, 1.8]) for (const side of ["left", "right"] as const) {
      const hull = played.reader.read({ second, side, rates: true }).bodies[0];
      assert.ok(hull?.type === "present" && hull.rates);
      for (const [i, wing] of ["wingA", "wingB"].entries()) {
        assertNear(played.value("craft", wing, second, "beat", side), 0, wing + " at boundary", 0.001);
        assertNear(hull.rates[i + 2]!, 0, wing + " at rest", 0.01);
      }
    }
  });

  test("go reports the conflict between a pinned craft and its path", (): void => {
    const impossible = drawActs({
      seconds: 1.5,
      gravity: 0,
      bodies: [{ id: "pinnedCraft", rig: CRAFT, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } }],
      statements: [
        AutoMovieMotionContact.hold({
          id: "pinned", from: STAGE_START, a: worldAt(ORIGIN), b: onPart("pinnedCraft"), lasts: null, stance: UNSTATED,
        }),
        AutoMovieMotionTravel.go({
          id: "stuck", from: STAGE_START, body: "pinnedCraft", frame: onPart("pinnedCraft"),
          marks: [{ at: 0 }, { at: 1, z: 1 }], faces: "keyed", lasts: null,
        }),
      ],
    });
    assertMissed(impossible, "m", "pinned/way/holds", "stuck/way/goes");
  });

  test("go banks with authored yaw, roll and angular rate on keyed marks without gravity", (): void => {
    // Circular arc: radius 10 m, 90 deg over 2 s, constant bank -25 deg.
    const radius = 10;
    const degrees = 90;
    const seconds = 2;
    const roll = -25;
    const speed = radius * degrees * AutoMovieGeometryQuaternion.DEG2RAD / seconds;
    const yawRate = degrees / seconds;
    const marks = [0, 1, 2, 3, 4].map((index) => {
      const share = index / 4;
      const angle = degrees * share * AutoMovieGeometryQuaternion.DEG2RAD;
      const sine = AutoMovieGeometryMath.sin(angle);
      const cosine = AutoMovieGeometryMath.cos(angle);
      return {
        at: seconds * share,
        x: radius * (1 - cosine),
        y: 0,
        z: radius * sine,
        velocity: { x: speed * sine, y: 0, z: speed * cosine },
        yaw: degrees * share,
        roll,
        rate: { x: 0, y: yawRate, z: 0 },
      };
    });
    const played = playActs({
      seconds,
      bodies: [{ id: "craft", rig: CRAFT, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } }],
      statements: [AutoMovieMotionTravel.go({
        id: "turns", from: STAGE_START, body: "craft", frame: onPart("craft"), faces: "keyed", lasts: null,
        marks: [marks[0]!, marks[1]!, ...marks.slice(2)],
      })],
    });
    for (const second of [0.25, 0.75, 1.25, 1.75]) {
      const share = second / seconds;
      const angle = degrees * share * AutoMovieGeometryQuaternion.DEG2RAD;
      const { position, rotation } = played.frame("craft", null, second);
      assertNear(distanceOf(position, { x: radius * (1 - AutoMovieGeometryMath.cos(angle)), y: 0, z: radius * AutoMovieGeometryMath.sin(angle) }), 0, `on the arc at ${second}`, 0.002);
      const expected = AutoMovieGeometryQuaternion.multiply(rotatedBy("y", degrees * share), rotatedBy("z", roll));
      assertNear(AutoMovieGeometryQuaternion.angle(rotation, expected) / AutoMovieGeometryQuaternion.DEG2RAD, 0, `banked attitude at ${second}`, 0.5);
    }
  });

  test("go rolls its treads as far as it goes, and its parts stop at a moment that something else gives", (): void => {
    const played = playActs({
      seconds: 2, gravity: 0,
      bodies: [GROUND, { id: "cart", rig: CART, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.1, z: 0 }, rotation: STILL } } }, {
        id: "craft", rig: CRAFT, start: { in: { type: "world" }, place: { position: { x: 2, y: 1, z: 0 }, rotation: STILL } },
      }],
      statements: [
        AutoMovieMotionTravel.go({
          id: "drives", from: STAGE_START, body: "cart", frame: onPart("cart"), marks: [{ at: 0 }, { at: 1.5, z: 0.6 }], faces: "keyed",
          rolls: { on: onPart("ground", "top"), treads: [onPart("cart", "roll")] }, lasts: null,
        }),
        AutoMovieMotionTravel.go({
          id: "idles", from: STAGE_START, body: "craft", frame: onPart("craft"), marks: [{ at: 0 }], faces: "keyed",
          turns: [{ joint: { of: "rotor" }, rate: 90, ramp: 0.2 }], lasts: at("drives/end", -0.5),
        }),
      ],
    });
    assertNear(played.frame("cart", null, 1.5).position.z, 0.6, "driven to the mark");
    assertNear(Math.abs(played.value("cart", "axle", 1.5) - played.value("cart", "axle", 0)), degreesOf(0.6 / 0.1), "turned by the way over the radius", 0.6);
    assertNear(played.second("idles/end"), 1, "ends with the stated moment");
    // Half of each ramp is lost.
    for (const second of [1, 1.5]) assertNear(played.value("craft", "rotor", second), 72, "the rotor has turned until then", 0.5);
    assertNear(distanceOf(played.frame("craft", null, 1.5).position, { x: 2, y: 1, z: 0 }), 0, "a single mark says that it stays");
  });

  test("a single mark keeps a body where it is against its weight, and one without marks goes with its leader", (): void => {
    const start = (x: number) => ({ in: { type: "world" as const }, place: { position: { x, y: 1, z: 0 }, rotation: STILL } });
    const turns = [{ joint: { of: "rotor" }, rate: 90, ramp: 0.2 }] as const;
    const led = AutoMovieMotionTravel.go({ id: "led", from: STAGE_START, body: "wing", frame: onPart("wing"), marks: null, faces: "keyed", turns, lasts: null });
    assert.ok(led.statements.every(({ id }) => id !== "end"), "no mark and no time ends it");
    const played = playActs({
      seconds: 1,
      bodies: [
        { id: "craft", rig: CRAFT, start: start(0) }, { id: "wing", rig: { ...CRAFT, id: "wing" }, start: start(1) },
        placeBox({ id: "tower", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { x: 3, y: 1, z: 0 } }),
      ],
      statements: [
        AutoMovieMotionTravel.go({ id: "hovers", from: STAGE_START, body: "craft", frame: onPart("craft"), marks: [{ at: 0 }], faces: "along", turns, lasts: 1 }),
        AutoMovieMotionTravel.go({ id: "stands", from: STAGE_START, body: "tower", frame: onPart("tower"), marks: [{ at: 0 }], faces: "keyed", lasts: 1 }),
        AutoMovieMotionTravel.follow({ id: "beside", from: STAGE_START, leader: onPart("craft"), lasts: null, members: [{ frame: onPart("wing"), later: 0, aside: { x: 1 } }] }),
        led,
      ],
    });
    for (const second of [0.3, 0.7, 1])
      for (const [id, x] of [["craft", 0], ["wing", 1], ["tower", 3]] as const)
        assertNear(distanceOf(played.frame(id, null, second).position, { x, y: 1, z: 0 }), 0, `${id} at ${second}`);
    for (const id of ["craft", "wing"]) assertNear(played.value(id, "rotor", 0.7) - played.value(id, "rotor", 0.3), 36, `${id} turns its rotor`, 0.5);
  });

  test("a manner draws the numbers of go for the acts it names alone, and both seeds repeat them", (): void => {
    const spread = { rate: 30, flap: 10, size: 5, lasts: 0.2 };
    const drawn = (mean: number, deviation: number, key: string): IAutoMovieNumberDrawn => ({ type: "drawn", law: "even", mean, deviation, per: "occurrence", key });
    const playSeed = (seed: number) => {
      const played = playActs({
        gravity: 0, seconds: 2.2,
        bodies: ["craft", "other"].map((id, index) => ({ id, rig: { ...CRAFT, id }, start: { in: { type: "world" }, place: { position: { x: index, y: 1, z: 0 }, rotation: STILL } } })),
        statements: [
          ...["craft", "other"].map((body) => AutoMovieMotionTravel.go({
            id: `${body} flies`, from: STAGE_START, body, frame: onPart(body), marks: [{ at: 0 }, { at: 1, z: 1 }], faces: "keyed",
            turns: [{ joint: { of: "rotor" }, rate: drawn(90, spread.rate, "rate"), ramp: 0.2 }],
            keys: [{ joint: { of: "flap" }, pace: { type: "eased" }, values: [[0, 0], [1, drawn(30, spread.flap, "flap")]] }],
            beats: [{ joints: [{ of: "wingA", size: drawn(20, spread.size, "size") }], period: 0.8, ramp: 0.1 }],
            lasts: drawn(1.5, spread.lasts, "lasts"),
          })),
          AutoMovieMotionVariation.manner({ id: "mood", body: "craft", during: during(STAGE_START, null), of: ["craft flies"], seed }),
        ],
      });
      return ["craft", "other"].map((body) => ({
        way: played.frame(body, null, 1).position.z,
        rate: 2 * (played.value(body, "rotor", 1) - played.value(body, "rotor", 0.5)), flap: played.value(body, "flap", 1), size: played.value(body, "wingA", 0.2), lasts: played.second(`${body} flies/end`),
      }));
    };
    const seven = withStageCompiler.replay(7, playSeed);
    const nineteen = withStageCompiler.replay(19, playSeed);
    const means = { rate: 90, flap: 30, size: 20, lasts: 1.5 };
    for (const [act, other] of [seven, nineteen]) {
      assertNear(act!.way, 1, "the mark is met whatever is drawn");
      for (const name of ["rate", "flap", "size", "lasts"] as const) {
        assertNear(other![name], means[name], `${name} of an act that the manner does not name is its mean`, 0.5);
        assert.ok(Math.abs(act![name] - means[name]) <= spread[name] + 0.5, `${name} lies within its spread`);
      }
    }
    for (const name of ["rate", "flap", "size", "lasts"] as const)
      assert.ok(Math.abs(seven[0]![name] - nineteen[0]![name]) > spread[name] / 100, `another seed draws another ${name}`);
  });

  test("a follower does the same as its leader, so many seconds later", (): void => {
    const later = sum({ value: 0.2, factor: 2 });
    const leader = onPart("leader");
    const behind = AutoMovieMotionTravel.follow({
      id: "behind", from: STAGE_START, leader, lasts: null, members: [{ frame: onPart("foal"), later, aside: { x: 0.5 } }],
    });
    const joint = findStatement(behind, "way/follows0", "relation");
    assert.ok(joint.a.type === "offset" && joint.a.from.type === "delayed");
    assert.equal(joint.a.from.frame, leader);
    assert.equal(joint.a.from.seconds, later);
    assert.deepEqual(joint.a.shift, { x: 0.5 });
    assert.deepEqual(joint.during, during(at("@Travel/begin"), null));
    const played = playActs({
      seconds: 2, gravity: 0,
      bodies: [0, 0.5].map((x, index) => placeBox({ id: ["leader", "foal"][index]!, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x, y: 0.1, z: 0 } })),
      statements: [
        AutoMovieMotionTravel.go({ id: "leads", from: STAGE_START, body: "leader", frame: onPart("leader"), marks: [{ at: 0 }, { at: 0.5, z: 0.4 }, { at: 1.5, z: 0.5 }], faces: "keyed", lasts: null }),
        behind,
      ],
    });
    const path = "behind/way/follows0";
    const relation = played.motion.relations.find(({ statement }) => statement.path.join("/") === path);
    assert.ok(relation && relation.a.type === "derived" && relation.a.rule.type === "offset", path);
    assert.deepEqual(relation.interval, { start: 0, end: 2 });
    const earlier = relation.a.of[0];
    assert.ok(earlier?.type === "derived" && earlier.rule.type === "delayed", path);
    assert.equal(earlier.rule.seconds, 0.4);
    const report = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
    assert.ok(report && report.answers.length > 0, path);
    assert.ok(report.answers.every(({ outcome }) => outcome.type === "met"), JSON.stringify(report));
    assert.ok(report.answers.some(({ interval }) => interval.start === 0 && interval.end === 2), path);
    for (const second of [0, 0.2, 0.4])
      assertNear(distanceOf(played.frame("foal", null, second).position, { x: 0.5, y: 0.1, z: 0 }), 0, "it waits while the leader sets out", 0.001);
    for (const second of [0.6, 1, 1.4, 1.8, 2]) {
      const own = played.frame("foal", null, second, second === 2 ? "left" : "right").position;
      const then = played.frame("leader", null, second - 0.4).position;
      assertNear(distanceOf(own, { ...then, x: then.x + 0.5 }), 0, `where the leader was before ${second}`);
    }
  });

  test("follow supports finite lasts, later: 0, bounded hold, rolling members, a second body kind", (): void => {
    const leader = onPart("leader");
    const hold = { x: bounded(0.05), y: bounded(0.05), z: bounded(0.05) };
    const follow = AutoMovieMotionTravel.follow({
      id: "follows", from: STAGE_START, leader, lasts: 1.5,
      members: [
        { frame: onPart("wingman"), later: 0, aside: { x: 0.5 }, hold },
        { frame: onPart("cart"), later: 0, aside: { x: -0.5 }, rolls: { on: onPart("ground", "top"), treads: [onPart("cart", "roll")] } },
      ],
    });
    for (const [index, member, x] of [[0, "wingman", 0.5], [1, "cart", -0.5]] as const) {
      const joint = findStatement(follow, "way/follows" + index, "relation");
      assert.deepEqual(joint.during, during(at("@Travel/begin"), at("@Travel/end")));
      assert.deepEqual(joint.b, onPart(member));
      assert.deepEqual(joint.hold, index === 0 ? hold : undefined);
      assert.ok(joint.a.type === "offset");
      assert.equal(joint.a.from, leader);
      assert.deepEqual(joint.a.shift, { x });
    }
    const tread = findStatement(follow, "way/rolls1-0/way/rolls", "relation");
    assert.equal(tread.meet, "surfaces");
    assert.deepEqual(tread.a, onPart("ground", "top"));
    assert.deepEqual(tread.b, onPart("cart", "roll"));
    const played = playActs({
      seconds: 2.2,
      gravity: 0,
      bodies: [
        GROUND,
        placeBox({ id: "leader", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: 0, y: 0.1, z: 0 } }),
        placeBox({ id: "wingman", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: 0.5, y: 0.1, z: 0 } }),
        { id: "cart", rig: CART, start: { in: { type: "world" }, place: { position: { x: -0.5, y: 0.1, z: 0 }, rotation: STILL } } },
      ],
      statements: [
        AutoMovieMotionTravel.go({ id: "leads", from: STAGE_START, body: "leader", frame: onPart("leader"), marks: [{ at: 0 }, { at: 2, z: 0.6 }], faces: "keyed", lasts: null }),
        follow,
      ],
    });
    assertNear(played.second("follows/end"), 1.5, "finite lasts end");
    assertNear(played.second("follows/way/rolls1-0/end"), played.second("follows/end"), "rolling ends with following");
    assertNear(played.frame("wingman", null, 1.2).position.z, played.frame("leader", null, 1.2).position.z, "later: 0 tracks leader", 0.06);
    assertNear(played.frame("cart", null, 1.2).position.z, played.frame("leader", null, 1.2).position.z, "rolling cart tracks leader", 0.01);
    assert.ok(Math.abs(played.value("cart", "axle", 1.2)) > 100, "rolling wheel axle turned along ground");
    assertEventOrder(played, ["follows/begin", "follows/end"]);
    assertEventOrder(played, ["follows/way/rolls1-0/begin", "follows/way/rolls1-0/end"]);
    const paths = ["follows/way/follows0", "follows/way/follows1", "follows/way/rolls1-0/way/rolls"];
    const end = played.second("follows/end");
    assert.equal(played.second("follows/begin"), 0);
    assert.equal(played.second("follows/way/rolls1-0/begin"), 0);
    assert.equal(played.second("follows/way/rolls1-0/end"), end);
    for (const path of paths) {
      const report = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
      assert.ok(report && report.answers.length > 0, path);
      assert.ok(report.answers.every(({ outcome }) => outcome.type === "met"), JSON.stringify(report));
      assert.ok(report.answers.some(({ interval }) => interval.start === 0 && interval.end === end), path);
    }
    const initial = played.value("cart", "axle", 0);
    for (const second of [0, 0.375, 0.75, 1.125, 1.2, 1.238, end]) {
      const side = second === end ? "left" : "right";
      const sample = played.reader.read({ second, side });
      const active = Array.from(sample.relations, (i) => played.motion.relations[i]!.statement.path.join("/"));
      assert.deepEqual(active.sort(), paths, `following at ${second} s`);
      const { position: lead, rotation: heading } = played.pose("leader", sample)(null);
      const { position: wing, rotation: attitude } = played.pose("wingman", sample)(null);
      const pose = played.pose("cart", sample);
      const { position: cart, rotation: chassis } = pose(null);
      assertNear(wing.x, lead.x + 0.5, "wingman x", 0.051);
      assertNear(wing.y, lead.y, "wingman y", 0.051);
      assertNear(wing.z, lead.z, "wingman z", 0.051);
      assertNear(distanceOf(cart, { ...lead, x: lead.x - 0.5 }), 0, `cart at ${second} s`, 0.001);
      const turn = played.value("cart", "axle", second, undefined, side) - initial;
      assertNear(turn, degreesOf(cart.z / 0.1), `wheel travel at ${second} s`, 0.6);
      const Q = AutoMovieGeometryQuaternion;
      assertNear(Q.angle(attitude, heading), 0, `wingman heading at ${second} s`, 0.5 * Q.DEG2RAD);
      assertNear(Q.angle(chassis, heading), 0, `chassis heading at ${second} s`, 0.5 * Q.DEG2RAD);
      const rolling = Q.multiply(heading, rotatedBy("x", initial + degreesOf(cart.z / 0.1)));
      assertNear(Q.angle(pose("rim").rotation, rolling), 0, `rim at ${second} s`, 0.5 * Q.DEG2RAD);
    }
    assert.deepEqual(Array.from(played.reader.read({ second: end, side: "right" }).relations), []);
  });

  test("follow reports the fixed follower missing its leader", (): void => {
    const stuck = drawActs({
      seconds: 1.5,
      gravity: 0,
      bodies: [
        placeBox({ id: "leader", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: ORIGIN }),
        placeBox({ id: "pinned", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { x: 0.5, y: 0, z: 0 } }),
      ],
      statements: [
        AutoMovieMotionTravel.go({ id: "leads", from: STAGE_START, body: "leader", frame: onPart("leader"), marks: [{ at: 0 }, { at: 1, z: 0.5 }], faces: "keyed", lasts: null }),
        AutoMovieMotionTravel.follow({
          id: "cant", from: STAGE_START, leader: onPart("leader"), lasts: 1,
          members: [{ frame: onPart("pinned"), later: 0, aside: { x: 0.5 } }],
        }),
      ],
    });
    assertMissed(stuck, "m", "cant/way/follows0");
    // The leader follows a keyed path on +Z, with no turn, while the follower is fixed.
    assertRelationGap(stuck.played, ["cant/way/follows0"],
      (time, _, side) => {
        const { position, rotation } = stuck.played.frame("leader", null, time, side);
        assertNear(AutoMovieGeometryQuaternion.angle(rotation, STILL), 0, "keyed heading", 0.5 * AutoMovieGeometryQuaternion.DEG2RAD);
        const shift = AutoMovieGeometryQuaternion.rotateVector(rotation, { ...ORIGIN, x: 0.5 });
        return { position: { x: position.x + shift.x, y: position.y + shift.y, z: position.z + shift.z }, rotation };
      },
      (time, _, side) => stuck.played.frame("pinned", null, time, side).position, stuck.errors);
  });

  test("tow supports finite lasts, authored hold, a sledge without rolls", (): void => {
    const played = playActs({
      seconds: 2,
      gravity: 0,
      bodies: [
        placeBox({ id: "tractor", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: 0, y: 0.1, z: 0.5 } }),
        placeBox({ id: "sledge", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: 0, y: 0.1, z: 0 } }),
      ],
      statements: [
        AutoMovieMotionTravel.go({ id: "pulls", from: STAGE_START, body: "tractor", frame: onPart("tractor"), marks: [{ at: 0 }, { at: 1.5, z: 0.6 }], faces: "keyed", lasts: null }),
        AutoMovieMotionTravel.tow({
          id: "tows", from: STAGE_START,
          by: { type: "offset", from: onPart("tractor"), by: { position: { x: 0, y: 0, z: -0.5 }, rotation: STILL } },
          at: onPart("sledge"),
          hold: { turnY: { type: "open" } },
          lasts: 1.2,
        }),
      ],
    });
    assertNear(played.second("tows/end"), 1.2, "finite lasts");
    assertNear(played.frame("sledge", null, 1.2).position.z, played.frame("tractor", null, 1.2).position.z - 0.5, "sledge follows hitch without rolls", 0.005);
  });

  test("tow reports the anchored sledge missing its hitch", (): void => {
    const impossible = drawActs({
      seconds: 1.2,
      gravity: 0,
      bodies: [
        placeBox({ id: "tractor", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: 0, y: 0.1, z: 0.5 } }),
        placeBox({ id: "anchored", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { x: 0, y: 0.1, z: 0 } }),
      ],
      statements: [
        AutoMovieMotionTravel.go({ id: "pulls", from: STAGE_START, body: "tractor", frame: onPart("tractor"), marks: [{ at: 0 }, { at: 1, z: 0.5 }], faces: "keyed", lasts: null }),
        AutoMovieMotionTravel.tow({
          id: "breaks", from: STAGE_START,
          by: { type: "offset", from: onPart("tractor"), by: { position: { x: 0, y: 0, z: -0.5 }, rotation: STILL } },
          at: onPart("anchored"),
          lasts: 1,
        }),
      ],
    });
    assertMissed(impossible, "m", "breaks/way/drawn");
  });
});

test("a mark at a moment and one at a drawn second each have one clock for the place, the attitude and the end", () => {
  const second = drawnAbout(1.5);
  const act = AutoMovieMotionTravel.go({
    id: "glides", from: STAGE_START, body: "craft", frame: onPart("craft"), faces: "keyed", lasts: null,
    marks: [{ at: 0 }, { at: at("cue"), z: 0.4, yaw: 20 }, { at: second, z: 1, yaw: 40 }],
  });
  const drawn = { type: "shared", id: "@Travel/mark2.at", number: second };
  const clocks = [at("@Travel/mark1"), at("@Travel/mark2")];
  assert.deepEqual(findStatement(act, "mark1", "instant").bounds, [{ after: at("cue"), least: 0, most: 0 }]);
  assert.deepEqual(findStatement(act, "mark2", "instant").bounds, [{ after: at("@Travel/begin"), least: drawn, most: drawn }]);
  assert.deepEqual(findStatement(act, "end", "instant").bounds, [{ after: clocks[1], least: 0, most: 0 }]);
  const goes = findStatement(act, "way/goes", "path");
  assert.ok(goes.course.type === "points" && goes.course.attitude.type === "keyed");
  assert.deepEqual(goes.course.points.slice(1).map((point) => point.at), clocks);
  assert.deepEqual(goes.course.attitude.keys.slice(1).map((key) => key.at), clocks);
  assert.deepEqual(goes.during.to, clocks[1]);
  const played = playActs({
    seconds: 2, gravity: 0, bodies: [placeBox({ id: "craft", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: ORIGIN })],
    statements: [after("cue", STAGE_START, 0.5), act],
  });
  // Without a manner a draw is its mean.
  for (const [name, time, z, yaw] of [["mark1", 0.5, 0.4, 20], ["mark2", 1.5, 1, 40]] as const) {
    assertNear(played.second(`glides/${name}`), time, name, 1e-9);
    const { position, rotation } = played.frame("craft", null, time, "left");
    assertNear(distanceOf(position, { ...ORIGIN, z }), 0, `place at ${name}`);
    assertNear(AutoMovieGeometryQuaternion.angle(rotation, rotatedBy("y", yaw)), 0, `attitude at ${name}`, Math.PI / 360);
  }
});

test("equal draws for the start and the stop of a beat and for a key keep names of their own", () => {
  const second = drawnAbout(0.2);
  const act = AutoMovieMotionTravel.go({
    id: "flaps", from: STAGE_START, body: "craft", frame: onPart("craft"), marks: null, faces: "keyed", lasts: 2,
    keys: [{ joint: { of: "flap" }, pace: { type: "eased" }, values: [[0, 0], [second, 30]] }],
    beats: [{ joints: [{ of: "wingA", size: 20 }, { of: "wingB", size: 20 }], period: 0.4, ramp: 0.1, trails: second, from: second, to: second }],
  });
  const named = (name: string) => ({ type: "shared", id: `@Travel/${name}`, number: second });
  const onBegin = (name: string) => ({ ...at("@Travel/begin"), offset: named(name) });
  assert.deepEqual(findStatement(act, "way/beats0/begin", "instant").bounds?.[0]?.after, onBegin("beats0.from"));
  assert.deepEqual(findStatement(act, "way/beats0/end", "instant").bounds?.at(-1)?.after, onBegin("beats0.to"));
  assert.deepEqual(findStatement(act, "way/keys0", "keys").keys.at(-1)?.at, onBegin("keys0.time1"));
  // The joints of a wave are multiples of one spacing.
  assert.deepEqual(findStatement(act, "way/beats0/way/lies", "addition").on.map(({ delay }) => delay), [0, 1].map((factor) => (
    { type: "sum", terms: [{ value: named("trails0"), factor }] })));
});

test.each([1, null])("carry leads a frame along points and a joint at a rate (lasts %s)", (lasts) => {
  const carriers = {
    leads: {
      pace: { type: "eased" }, tolerance: { distance: 0.002, angle: 0.5 },
      course: {
        type: "points", frame: onPart("craft"), in: { type: "world" }, points: [{ place: { ...ORIGIN, z: 0.6 } }],
        attitude: { type: "along", axis: { ...ORIGIN, z: 1 }, upright: { ...ORIGIN, y: 1 } },
      },
    },
    spins: { pace: { type: "even", ramp: 0.2 }, course: { type: "rate", coordinate: { body: "craft", of: "rotor" }, rate: 90 } },
  } as const;
  const acts = (["leads", "spins"] as const).map((id) => {
    const act = AutoMovieMotionTravel.carry({ id, from: STAGE_START, carrier: carriers[id], lasts });
    const { course, pace, tolerance, during: interval } = findStatement(act, "way/carries", "path");
    assert.deepEqual(stated({ course, pace, tolerance }), carriers[id]);
    assert.deepEqual(interval, during(at("@Travel/begin"), lasts === null ? null : at("@Travel/end")));
    assert.equal(act.statements.some((one) => one.id === "end"), lasts !== null);
    return act;
  });
  const played = playActs({
    seconds: 1.5, gravity: 0, statements: acts,
    bodies: [{ id: "craft", rig: CRAFT, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } }],
  });
  const end = lasts ?? 1.5;
  if (lasts !== null) for (const id of ["leads", "spins"]) assertNear(played.second(`${id}/end`), end, id, 1e-9);
  // An eased way has gone half of its length at half of its time.
  for (const [second, z] of [[0, 0], [end / 2, 0.3], [end, 0.6], [1.5, 0.6]] as const)
    assertNear(distanceOf(played.frame("craft", null, second, second === 0 ? "right" : "left").position, { ...ORIGIN, z }), 0, `led at ${second}`, 0.003);
  // Half of each ramp is lost.
  for (const second of [end, 1.5]) assertNear(played.value("craft", "rotor", second, undefined, "left"), 90 * (end - 0.2), "turned", 0.5);
});

test.each([0.1, 0.35])("a follower reverses with its leader after %d s", (later) => {
  const played = playActs({
    seconds: 2.5, gravity: 0,
    bodies: ["leader", "foal"].map((id, i) => placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { ...ORIGIN, x: i * 0.5 } })),
    statements: [
      AutoMovieMotionTravel.go({
        id: "leads", from: STAGE_START, body: "leader", frame: onPart("leader"), faces: "keyed", lasts: null,
        marks: [{ at: 0, velocity: ORIGIN }, { at: 1, z: 0.4, velocity: ORIGIN }, { at: 2, velocity: ORIGIN }],
      }),
      AutoMovieMotionTravel.follow({
        id: "behind", from: STAGE_START, leader: onPart("leader"), lasts: null,
        members: [{ frame: onPart("foal"), later, aside: { x: 0.5 } }],
      }),
    ],
  });
  for (const [time, z, speed] of [[0.5, 0.2, 0.6], [1, 0.4, 0], [1.5, 0.2, -0.6]] as const) {
    const second = time + later;
    for (const side of ["left", "right"] as const) {
      assertNear(played.frame("foal", null, second, side).position.z, z, "delayed path", 0.001);
      const body = played.reader.read({ second, side, rates: true }).bodies[1];
      assert.ok(body?.type === "present" && body.velocities);
      assertNear(body.velocities[2]!, speed, "delayed cubic velocity", 0.01);
    }
  }
});

test("a hitch joins and releases two translating and spinning bodies", () => {
  const bodies = ["tractor", "sledge"].map((id, i) => {
    const body = placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { ...ORIGIN, z: i === 0 ? 0.5 : 0 } });
    return { ...body, start: { ...body.start!, velocity: { linear: { ...ORIGIN, z: 0.2 }, angular: { ...ORIGIN, z: 30 } } } };
  });
  const played = playActs({
    seconds: 2, gravity: 0, bodies,
    statements: [AutoMovieMotionTravel.tow({
      id: "tows", from: at("start", 0.5), lasts: 1,
      by: { type: "offset", from: onPart("tractor"), by: { position: { ...ORIGIN, z: -0.5 }, rotation: STILL } },
      at: onPart("sledge"),
    })],
  });
  for (const second of [0.5, 1, 1.5, 1.75]) for (const side of ["left", "right"] as const) {
    const frame = played.frame("sledge", null, second, side);
    assertNear(frame.position.z, 0.2 * second, "sledge position", 0.001);
    assertNear(AutoMovieGeometryQuaternion.angle(frame.rotation, rotatedBy("z", 30 * second)), 0, "sledge roll", Math.PI / 360);
    const body = played.reader.read({ second, side, rates: true }).bodies[1];
    assert.ok(body?.type === "present" && body.velocities);
    assertNear(body.velocities[2]!, 0.2, "sledge velocity", 0.001);
    assertNear(body.velocities[5]!, 30, "sledge spin", 0.5);
  }
});
