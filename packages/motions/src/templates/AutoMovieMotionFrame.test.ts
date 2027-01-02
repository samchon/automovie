import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sum } from "../internal/statement/sum";
import { STAGE_START } from "../internal/test/staging/STAGE_START";
import { assertActJoins } from "../internal/test/staging/assertActJoins";
import { assertNear } from "../internal/test/staging/assertNear";
import { checkVaried } from "../internal/test/staging/checkVaried";
import { compileActs } from "../internal/test/staging/compileActs";
import { distanceOf } from "../internal/test/staging/distanceOf";
import { drawnAbout } from "../internal/test/staging/drawnAbout";
import { placeBox } from "../internal/test/staging/placeBox";
import { playActs } from "../internal/test/staging/playActs";
import { useStageCompiler } from "../internal/test/staging/useStageCompiler";
import { velocityAt } from "../internal/test/staging/velocityAt";
import {
  AUTO_MOVIE_MOTION_UNSTATED,
  AutoMovieMotionContact,
  AutoMovieMotionFrame,
  AutoMovieMotionTravel,
} from "..";

useStageCompiler();

/** Half a degree, in radians. */
const HALF_DEGREE: number = Math.PI / 360;
/** Half a percent of the 80 mm side of the smaller box. */
const BOX_ERROR: number = 0.005 * 0.08;

describe("The places and moments of an act", (): void => {
  test("a site has the name that the rig of its own body has for it", (): void => {
    const robot = { id: "r", names: { leftPalm: "gripperL" } };
    assert.deepEqual(AutoMovieMotionFrame.on("a"), { type: "body", body: "a" });
    assert.deepEqual(AutoMovieMotionFrame.on("a", "leftPalm"), { type: "body", body: "a", frame: "leftPalm" });
    assert.deepEqual(AutoMovieMotionFrame.on(robot, "leftPalm"), { type: "body", body: "r", frame: "gripperL" });
    assert.deepEqual(AutoMovieMotionFrame.on(robot, "head"), { type: "body", body: "r", frame: "head" });
  });

  test("a frame stands beside another one along the axes of that one, and may be turned", (): void => {
    const floor = AutoMovieMotionFrame.on("floor", "top");
    const origin = { x: 0, y: 0, z: 0 };
    const level = { x: 0, y: 0, z: 0, w: 1 };
    assert.deepEqual(AutoMovieMotionFrame.beside(floor, { x: 0.1, z: -0.2 }), {
      type: "offset", from: floor, by: { position: origin, rotation: level }, shift: { x: 0.1, z: -0.2 },
    });
    assert.deepEqual(AutoMovieMotionFrame.beside(floor, {}, AutoMovieMotionFrame.turned("y", 90)), {
      type: "offset", from: floor, by: { position: origin, rotation: { ...level, turns: [{ axis: "y", degrees: 90 }] } }, shift: {},
    });
    // A drawn or tabled angle stays the quantity that the author wrote.
    const table = { type: "table", by: "skill", rows: [{ at: 0, value: 10 }, { at: 1, value: 30 }] } as const;
    for (const degrees of [drawnAbout(30), table])
      assert.deepEqual(AutoMovieMotionFrame.turned("x", degrees), { ...level, turns: [{ axis: "x", degrees }] });
  });

  test("a site that is faced keeps its place and turns half about its own +Z", (): void => {
    const palm = AutoMovieMotionFrame.on("a", "leftPalm");
    // The quaternion of 180 degrees about +Z.
    assert.deepEqual(AutoMovieMotionFrame.facing(palm), {
      type: "offset", from: palm, by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
    });
  });

  test("a moment, a frame as it stood then and a hold that keeps it name the same instant", (): void => {
    const lifts = AutoMovieMotionFrame.moment("picks/lifts");
    assert.deepEqual(lifts, { type: "instant", id: "picks/lifts" });
    assert.deepEqual(AutoMovieMotionFrame.moment("picks/lifts", -0.5), { type: "instant", id: "picks/lifts", offset: -0.5 });
    const cup = AutoMovieMotionFrame.on("cup");
    assert.deepEqual(AutoMovieMotionFrame.held(cup, lifts), { type: "held", frame: cup, at: lifts });
    const kept = AutoMovieMotionFrame.kept(lifts);
    assert.deepEqual(Object.keys(kept).sort(), ["turnX", "turnY", "turnZ", "x", "y", "z"]);
    for (const direction of Object.values(kept)) assert.deepEqual(direction, { type: "kept", at: lifts });
    // The moment identifies its draw, so all directions have to state it alike.
    const offset = drawnAbout(-0.5);
    for (const direction of Object.values(AutoMovieMotionFrame.kept(AutoMovieMotionFrame.moment("picks/lifts", offset))))
      assert.deepEqual(direction, { type: "kept", at: { type: "instant", id: "picks/lifts", offset } });
  });

  test("frame and moment references compose into a played action that varies under a manner", (): void => {
    const padAt = (who: checkVaried.Who) => checkVaried.placed(who, { x: 0, y: 0.9, z: 0.6 });
    const zero = { type: "held" as const, value: 0 };
    const fixed = { x: zero, y: zero, z: zero, turnX: zero, turnY: zero, turnZ: zero };
    checkVaried({
      seconds: 2.4,
      gravity: 0,
      props: (["named", "beside"] as const).map((who) =>
        placeBox({ id: `${who}Pad`, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 0.5, at: padAt(who) }),
      ),
      body: (who) => placeBox({ id: who, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.5, at: checkVaried.placed(who, { x: 0, y: 1.25, z: 0.6 }) }),
      numbers: {
        arrives: checkVaried.span(0.6, "begin", "contact"),
        hold: checkVaried.span(0.3, "contact", "end"),
      },
      act: (who, { arrives, hold }) => {
        const actId: string = checkVaried.actOf(who);
        const start = AutoMovieMotionFrame.moment(STAGE_START.id);
        const pad = AutoMovieMotionFrame.held(AutoMovieMotionFrame.on(`${who}Pad`), start);
        const target = AutoMovieMotionFrame.beside(pad, { x: 0.03, y: 0.05, z: -0.02 }, AutoMovieMotionFrame.turned("y", sum(60, 30)));
        // The rig of this body has another name for the palm.
        const palm = AutoMovieMotionFrame.on({ id: who, names: { leftPalm: "top" } }, "leftPalm");
        const reached = AutoMovieMotionFrame.moment(`${actId}/end`);
        const padMoved = AutoMovieMotionFrame.beside(pad, { z: 0.4 });
        return [
          AutoMovieMotionContact.hold({
            id: actId,
            from: start,
            a: AutoMovieMotionFrame.facing(target),
            b: palm,
            hold: fixed,
            arrives,
            lasts: AutoMovieMotionFrame.moment(`${actId}/contact`, hold),
            stance: AUTO_MOVIE_MOTION_UNSTATED,
          }),
          // Move the pad +0.4 m along +Z so live `on(pad)` differs from `held(on(pad), start)`.
          AutoMovieMotionContact.hold({
            id: `${who} movesPad`,
            from: start,
            a: padMoved,
            b: AutoMovieMotionFrame.on(`${who}Pad`),
            hold: fixed,
            arrives: 0.35,
            lasts: null,
            stance: AUTO_MOVIE_MOTION_UNSTATED,
          }),
          AutoMovieMotionContact.rest({
            id: `${who} rests`,
            from: reached,
            a: target,
            b: palm,
            hold: AutoMovieMotionFrame.kept(reached),
            lasts: AutoMovieMotionFrame.moment(`${actId}/end`, 0.2),
            stance: AUTO_MOVIE_MOTION_UNSTATED,
          }),
        ];
      },
      holds: (played, who) => {
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const end: number = checkVaried.secondOf(played, who, "end");
        const restEnd: number = played.second(`${who} rests/end`);
        const { x: padX, y: padY, z: padZ } = padAt(who);
        const expected = { x: padX + 0.03, y: padY + 0.05, z: padZ - 0.02 };
        assertNear(restEnd - end, 0.2, `${who} outside-of rest stays 0.2 s`, 0.002);
        // The live pad really moved +0.4 m along +Z, while `held` kept the original start place.
        assertNear(played.frame(`${who}Pad`, null, contact).position.z, padAt(who).z + 0.4, `${who} pad moved away`, 0.005);
        assertNear(distanceOf(played.frame(who, "top", contact).position, expected), 0, `${who} reaches frozen pad`, BOX_ERROR);
        // A quarter about +Y and then half a turn about its own +Z: top +Y = (0, -1, 0), top +Z = (+1, 0, 0).
        const faced = { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2, w: 0 };
        const checkFrame = (second: number, side: "left" | "right", label: string): void => {
          const frame = played.frame(who, "top", second, side);
          assertNear(distanceOf(frame.position, expected), 0, `${who} ${label} position`, BOX_ERROR);
          assertNear(AutoMovieGeometryQuaternion.angle(frame.rotation, faced), 0, `${who} ${label} attitude`, HALF_DEGREE);
        };
        checkFrame(contact, "right", "contact");
        checkFrame(end, "left", "before join");
        checkFrame(end, "right", "after join");
        checkFrame(end + 0.1, "right", "mid kept rest");
        checkFrame(restEnd, "left", "end of kept rest");
        const names = [`${checkVaried.actOf(who)}/contact`, `${checkVaried.actOf(who)}/end`, `${who} rests/end`];
        assert.deepEqual(played.motion.events.filter(({ kind }) => kind === "instant")
          .map(({ statement }) => statement.path.join("/")).filter((name) => names.includes(name)), names);
        assertActJoins(played, who, ["top"], names);
        // Neither stationary hold imparts an impulse at the handover.
        const index = played.motion.bodies.findIndex(({ id }) => id === who);
        for (const side of ["left", "right"] as const) {
          const body = played.reader.read({ second: end, side, rates: true }).bodies[index];
          assert.ok(body?.type === "present" && body.velocities);
          body.velocities.forEach((rate, i) => assertNear(rate, 0, `${who} ${side} velocity ${i}`, i % 6 < 3 ? 0.001 : 0.5));
        }
        const beforeJoin = played.frame(who, "top", end, "left");
        const afterJoin = played.frame(who, "top", end, "right");
        assertNear(distanceOf(beforeJoin.position, afterJoin.position), 0, `${who} join position continuity`, BOX_ERROR);
        assertNear(AutoMovieGeometryQuaternion.angle(beforeJoin.rotation, afterJoin.rotation), 0, `${who} join rotation continuity`, HALF_DEGREE);
      },
    });
  });

  test("a kept rider leaves a moving cart at a named offset and detaches cleanly without momentum drift", () => {
    const start = AutoMovieMotionFrame.moment("start");
    const cart = AutoMovieMotionFrame.on("cart");
    const half = { x: 0.04, y: 0.04, z: 0.04 };
    const zero = { x: 0, y: 0, z: 0 };
    const ride = (name: string) => ({
      seconds: 1.2, gravity: 0,
      bodies: [
        placeBox({ id: "cart", half, mass: 2, at: { x: 0, y: 0.9, z: 0 } }),
        placeBox({ id: "rider", half, mass: 0.2, at: { x: 0, y: 1.02, z: 0 } }),
      ],
      statements: [
        AutoMovieMotionTravel.go({
          id: "moves", from: start, body: "cart", frame: cart, faces: "keyed", lasts: null,
          marks: [{ at: 0, velocity: zero }, { at: 0.8, z: 0.4, velocity: zero }],
        }),
        AutoMovieMotionContact.rest({
          id: "rides", from: start, until: AutoMovieMotionFrame.moment(name, -0.4),
          a: cart, b: AutoMovieMotionFrame.on("rider"), hold: AutoMovieMotionFrame.kept(start),
          lasts: null, stance: AUTO_MOVIE_MOTION_UNSTATED,
        }),
      ],
    });
    const played = playActs(ride("moves/end"));
    const [hold] = played.motion.relations;
    assert.ok(hold);
    assert.equal(played.motion.relations.length, 1);
    assertNear(played.second("moves/end"), 0.8, "the cart keeps its clock");
    assertNear(hold.interval.end, 0.4, "release");
    const at = hold.interval.end;
    const cartSpeed = velocityAt(played, "cart", null, at, "left").z;
    assert.ok(cartSpeed > 0.1, "the cart is moving");
    const index = played.motion.bodies.findIndex(({ id }) => id === "rider");
    for (const side of ["left", "right"] as const) {
      const sample = played.reader.read({ second: at, side, rates: true });
      const rider = sample.bodies[index];
      assert.ok(rider?.type === "present" && rider.velocities);
      assert.equal(sample.relations.includes(0), side === "left");
      const cartAt = played.frame("cart", null, at, side).position;
      assertNear(distanceOf(played.pose("rider", sample)(null).position, { ...cartAt, y: 1.02 }), 0, side, BOX_ERROR);
      const expectedSpeed: number = side === "left" ? cartSpeed : 0;
      assertNear(rider.velocities[2]!, expectedSpeed, "release speed " + side);
      assertNear(velocityAt(played, "rider", null, at, side).z, expectedSpeed, "played speed " + side);
    }
    // After release, the cart continues to z = 0.4 while the unstated rider stays at its release position.
    const releasedAt = played.frame("rider", null, at, "left").position;
    assertNear(distanceOf(played.frame("rider", null, 0.8).position, releasedAt), 0, "rider stays where released", BOX_ERROR);
    assertNear(played.frame("cart", null, 0.8).position.z, 0.4, "cart finishes its move", BOX_ERROR);
    const missing = compileActs(ride("moves/missingStop"));
    assert.ok(!missing.success);
    assert.ok(missing.errors.some(({ path, reason }) => (path + reason).includes("missingStop")));
  });

  test("a frame held on its way stays where it was then, and a kept hold goes on with a partner that moves", (): void => {
    const start = AutoMovieMotionFrame.moment(STAGE_START.id);
    const passing = AutoMovieMotionFrame.moment(STAGE_START.id, 0.4);
    const cart = AutoMovieMotionFrame.on("cart");
    const origin = { x: 0, y: 0, z: 0 };
    const zero = { type: "held" as const, value: 0 };
    const fixed = { x: zero, y: zero, z: zero, turnX: zero, turnY: zero, turnZ: zero };
    const played = playActs({
      seconds: 1.2, gravity: 0,
      bodies: [
        placeBox({ id: "cart", half: { x: 0.1, y: 0.05, z: 0.1 }, mass: 2, at: { x: 0, y: 0.9, z: 0 } }),
        placeBox({ id: "rider", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.2, at: { x: 0.02, y: 1.02, z: 0.01 } }),
        placeBox({ id: "marker", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.2, at: { x: 0, y: 1.5, z: 0 } }),
      ],
      statements: [
        AutoMovieMotionTravel.go({
          id: "moves", from: start, body: "cart", frame: cart, faces: "keyed", lasts: null,
          marks: [{ at: 0, velocity: origin }, { at: 0.8, z: 0.4, velocity: origin }, { at: 1.2, z: 0.4, velocity: origin }],
        }),
        AutoMovieMotionContact.rest({
          id: "rides", from: start, a: cart, b: AutoMovieMotionFrame.on("rider"),
          hold: AutoMovieMotionFrame.kept(start), lasts: null, stance: AUTO_MOVIE_MOTION_UNSTATED,
        }),
        AutoMovieMotionContact.hold({
          id: "marks", from: passing, a: AutoMovieMotionFrame.beside(AutoMovieMotionFrame.held(cart, passing), { y: 0.4 }), b: AutoMovieMotionFrame.on("marker"),
          hold: fixed, arrives: 0.4, lasts: null, stance: AUTO_MOVIE_MOTION_UNSTATED,
        }),
      ],
    });
    const cartAt = (second: number) => played.frame("cart", null, second).position;
    const halfway: number = cartAt(0.4).z;
    assert.ok(halfway > 0.05 && halfway < 0.35, `the cart is on its way at ${halfway}`);
    // A keyed 400 mm move with zero velocity at both ends is symmetric.
    assertNear(halfway, 0.2, "cart halfway at the freeze", BOX_ERROR);
    assertNear(cartAt(0.8).z, 0.4, "the cart arrives");
    // The cart goes on, but the frame of the marker does not.
    for (const second of [0.8, 1.2]) {
      const marker = played.frame("marker", null, second);
      assertNear(distanceOf(marker.position, { x: 0, y: 1.3, z: halfway }), 0, `the marker at ${second}`, BOX_ERROR);
      assertNear(distanceOf(marker.position, { x: 0, y: 1.3, z: 0.2 }), 0, "marker at the authored midpoint", BOX_ERROR);
    }
    for (const second of [0, 0.2, 0.4, 0.6, 0.8, 1.2]) {
      const { x, y, z } = cartAt(second);
      assertNear(distanceOf(played.frame("rider", null, second).position, { x: x + 0.02, y: y + 0.12, z: z + 0.01 }), 0, `the rider at ${second}`, BOX_ERROR);
    }
    for (const body of ["cart", "rider", "marker"]) assertActJoins(played, body, [null], ["marks/begin", "marks/contact"]);
  });

  test("a frozen frame keeps its quarter turn while the rider turns with the cart", (): void => {
    const start = AutoMovieMotionFrame.moment(STAGE_START.id);
    const passing = AutoMovieMotionFrame.moment(STAGE_START.id, 0.4);
    const cart = AutoMovieMotionFrame.on("cart");
    const frozen = AutoMovieMotionFrame.held(cart, passing);
    const tipped = AutoMovieMotionFrame.beside(frozen, { z: 0.4 }, AutoMovieMotionFrame.turned("x", 90));
    const spun = AutoMovieMotionFrame.beside(tipped, {}, AutoMovieMotionFrame.turned("z", 90));
    const zero = { type: "held" as const, value: 0 };
    const half = { x: 0.04, y: 0.04, z: 0.04 };
    const played = playActs({
      seconds: 1.2, gravity: 0,
      bodies: [
        placeBox({ id: "cart", half, mass: 2, at: { x: 0, y: 0.9, z: 0 } }),
        placeBox({ id: "rider", half, mass: 0.2, at: { x: 0.1, y: 1.02, z: 0 } }),
        placeBox({ id: "marker", half, mass: 0.2, at: { x: 0.4, y: 1.3, z: 0 } }),
      ],
      statements: [
        AutoMovieMotionTravel.go({
          id: "turns", from: start, body: "cart", frame: cart, faces: "keyed", lasts: null,
          marks: [{ at: 0 }, { at: 0.4, yaw: 90 }, { at: 0.8, yaw: 180 }, { at: 1.2, yaw: 180 }],
        }),
        AutoMovieMotionContact.rest({
          id: "rides", from: start, a: cart, b: AutoMovieMotionFrame.on("rider"),
          hold: AutoMovieMotionFrame.kept(start), lasts: null, stance: AUTO_MOVIE_MOTION_UNSTATED,
        }),
        AutoMovieMotionContact.hold({
          id: "marks", from: passing, a: AutoMovieMotionFrame.facing(spun), b: AutoMovieMotionFrame.on("marker"),
          hold: { x: zero, y: zero, z: zero, turnX: zero, turnY: zero, turnZ: zero },
          arrives: 0.4, lasts: null, stance: AUTO_MOVIE_MOTION_UNSTATED,
        }),
      ],
    });
    for (const [second, x, z, y, w] of [[0.4, 0, -0.1, Math.SQRT1_2, Math.SQRT1_2], [0.8, -0.1, 0, 1, 0]] as const) {
      const rider = played.frame("rider", null, second);
      assertNear(distanceOf(rider.position, { x, y: 1.02, z }), 0, `rider at ${second}`, BOX_ERROR);
      assertNear(AutoMovieGeometryQuaternion.angle(rider.rotation, { x: 0, y, z: 0, w }), 0, "rider yaw", HALF_DEGREE);
    }
    // Local +Z at the quarter turn points along world +X. The final axes are -X, -Z and -Y.
    for (const second of [0.8, 1.2]) {
      const marker = played.frame("marker", null, second);
      assertNear(distanceOf(marker.position, { x: 0.4, y: 0.9, z: 0 }), 0, "frozen offset", BOX_ERROR);
      assertNear(AutoMovieGeometryQuaternion.angle(marker.rotation, { x: 0, y: Math.SQRT1_2, z: -Math.SQRT1_2, w: 0 }), 0, "frozen axes", HALF_DEGREE);
    }
    for (const body of ["cart", "rider", "marker"]) assertActJoins(played, body, [null], ["marks/begin", "marks/contact"]);
  });
});
