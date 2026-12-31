import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieRig, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertMovingCut } from "../../../internal/test/staging/assertMovingCut";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { assertThrown } from "../../../internal/test/staging/assertThrown";
import { deliveryStand } from "../../../internal/test/staging/deliveryStand";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionThrowing } from "./AutoMovieMotionThrowing";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const SMALL: IAutoMovieVector3 = { x: 0.03, y: 0.03, z: 0.03 };
const START: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
const TARGET: IAutoMovieVector3 = { x: 0.2, y: 0.5, z: 2.2 };
const BACK: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.5 };
const middle = onPart("ball", "middle");
const STANDS = { bearings: [], balanced: [], root: null, named: [], free: [] } as const;
const THROW = {
  id: "throws", from: STAGE_START, thrown: middle, grips: [{ a: onPart("arm", "tip"), b: middle, hold: OPEN }],
  windup: {
    type: "joints",
    joints: [
      { coordinate: { body: "arm", of: "lift" }, begins: 0.3, turn: 45, at: 10, share: 0.7 },
      { coordinate: { body: "arm", of: "bend" }, begins: 0.2, turn: -130, at: -70, share: 0.6 },
    ],
  },
  leaves: { type: "place", target: worldAt(TARGET), arrives: 0.6 }, preparation: 0.5, finish: 0.4, opens: null, ...STANDS,
} as const;

describe("A thing that is thrown and caught", (): void => {
  test("a balanced throw places the root and a second member at release", () => {
    const stand = deliveryStand("throws/throws", "throws/release");
    const played = playActs({
      seconds: 2, bodies: [...stand.bodies, placeBox({ id: "ball", half: SMALL, mass: 0.2, at: START })],
      statements: [AutoMovieMotionThrowing.throwObject({
        ...THROW, ...stand.stance, delivery: 0.4, goes: null, guides: [], returns: [],
      })],
    });
    stand.check(played);
    assertNear(distanceOf(played.frame("ball", "middle", 1.5).position, TARGET), 0, "target");
  });

  test.each([false, true])("a second end guides the thing, lets go before the release, and the thrower comes back, bearing %s", (bearing): void => {
    const played = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "ball", half: SMALL, mass: 0.2, at: START }),
        // Its arm points along -X, so that both tips begin at one place.
        placeReacher({ id: "other", length: 0.5, at: { x: START.z, y: 0, z: START.z }, facing: -90 }),
      ],
      statements: [AutoMovieMotionThrowing.throwObject({
        ...THROW, bearings: bearing ? [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] : [], delivery: 0.4, goes: null, guides: [{ a: onPart("other", "tip"), b: middle, hold: OPEN, lets: 0.2 }],
        returns: [{ end: onPart("arm", "tip"), target: worldAt(BACK), arrives: 0.5, stance: UNSTATED }],
      })],
    });
    if (bearing) assertRootBearing(played, "throws/throws", "arm", 0);
    for (const [name, second] of [["turn", 0.5], ["lets0", 0.7], ["release", 0.9], ["finish", 1.3], ["arrival", 1.5], ["end", 1.8]] as const) assertNear(played.second(`throws/${name}`), second, name);
    for (const second of [0, 0.3, 0.6]) for (const holder of ["arm", "other"])
      assertNear(distanceOf(played.frame(holder, "tip", second).position, played.frame("ball", "middle", second).position), 0, `${holder} holds it at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 0.89).position, played.frame("ball", "middle", 0.89).position), 0, "it is held until the release");
    assertNear(distanceOf(played.frame("ball", "middle", 1.5).position, TARGET), 0, "target");
    assertNear(distanceOf(played.frame("arm", "tip", 1.8).position, BACK), 0, "back");
    assertJoined(played, "arm", [null, "tip"], ["throws/turn", "throws/lets0", "throws/release", "throws/finish", "throws/end"]);
    assertJoined(played, "ball", [null], ["throws/turn", "throws/lets0", "throws/release"]);
  });

  test("each guide holds the thing from the begin until its own time after the turning point", (): void => {
    const group = AutoMovieMotionThrowing.throwObject({
      ...THROW, delivery: 0.4, goes: null, returns: [],
      guides: [{ a: onPart("other", "tip"), b: middle, hold: OPEN, lets: 0.2 }, { a: onPart("third", "tip"), b: middle, lets: at("cue") }],
    });
    for (const [index, holder, bounds] of [
      [0, "other", [{ after: at("@Throwing/turn"), least: 0, prefers: 0.2 }]],
      [1, "third", [{ after: at("@Throwing/turn"), least: 0 }, { after: at("cue"), least: 0, most: 0 }]],
    ] as const) {
      assert.deepEqual(findStatement(group, `lets${index}`, "instant").bounds, bounds);
      const { a, b, hold, during } = findStatement(group, `way/guides${index}/way/holds`, "relation");
      assert.deepEqual([a, b, hold], [onPart(holder, "tip"), middle, index === 0 ? OPEN : undefined]);
      assert.deepEqual([during.from, during.to], [at("@Contact/contact"), at("@Contact/end")]);
      assert.deepEqual(findStatement(group, `way/guides${index}/contact`, "instant").bounds, [{ after: at("@Contact/begin"), least: 0, most: 0 }]);
      assert.deepEqual(findStatement(group, `way/guides${index}/end`, "instant").bounds?.at(-1), { after: at(`@Throwing/lets${index}`), least: 0, most: 0 });
    }
  });

  test("a drawn end calls off the throw, its guides and its return at one moment, and the steps go on", (): void => {
    const act = AutoMovieMotionThrowing.throwObject({
      ...THROW, until: { ...STAGE_START, offset: drawnAbout(0.7) }, delivery: 0.4,
      goes: { beats: [{ name: "stride", arrives: 0.5, sets: null, turns: null, root: null, named: [], joints: [], free: [] }], contacts: [], balanced: [] },
      guides: [{ a: onPart("other", "tip"), b: middle, hold: OPEN, lets: 0.2 }],
      returns: [{ end: onPart("arm", "tip"), target: worldAt(BACK), arrives: 0.5, stance: UNSTATED }],
    });
    assert.deepEqual(sharedDraws(act), new Map([[0.7, "@Throwing/cut.offset"]]));
    // The guide and the return stand in the outer way, and the throw has its own.
    const cut = findStatement(act, "way", "group");
    assert.ok(cut.until !== undefined);
    assert.deepEqual(cut.statements.map(({ id }) => id), ["guides0", "returns0"]);
    assert.deepEqual(findStatement(act, "throws/way", "group").until, cut.until);
    assert.equal(findStatement(act, "goes/way", "group").until, undefined);
  });

  test("a thing that is let go flies on with the speed that the hand gave it", (): void => {
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "ball", half: SMALL, mass: 0.2, at: START })],
      statements: [AutoMovieMotionThrowing.throwObject({ ...THROW, delivery: 0.4, goes: null, guides: [], returns: [] })],
    });
    const release = played.second("throws/release");
    const arrival = played.second("throws/arrival");
    assertNear(release, 0.9, "release");
    assertNear(arrival, 1.5, "arrival");
    for (const { coordinate: { of }, begins, turn, at } of THROW.windup.joints) {
      assertNear(played.value("arm", of, release - begins), turn, `windup of ${of}`, 0.5);
      assertNear(played.value("arm", of, release), at, `${of} at release`, 0.5);
    }
    assertNear(distanceOf(played.frame("ball", "middle", arrival).position, TARGET), 0, "target");
    assertThrown(played, "arm", "ball", release, 0.02);
  });

  test("a windup by place brings the ball through the release at the speed of the hand", () => {
    const release = { x: 0, y: 0.75, z: 0.65 };
    const turn = { x: 0, y: 0, z: -0.15 };
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "ball", half: SMALL, mass: 0.2, at: START })],
      statements: [AutoMovieMotionThrowing.throwObject({
        ...THROW, delivery: 0.4, goes: null, guides: [], returns: [],
        windup: { type: "place", turn, release: worldAt(release) },
      })],
    });
    const at = (moment: string) => played.frame("ball", "middle", played.second(`throws/${moment}`)).position;
    assertNear(distanceOf(at("turn"), { ...release, z: release.z + turn.z }), 0, "turn");
    assertNear(distanceOf(at("release"), release), 0, "release");
    assertNear(distanceOf(at("arrival"), TARGET), 0, "target");
    assertThrown(played, "arm", "ball", played.second("throws/release"), 0.02);
  });

  test("a beat of the way that the body goes may give the release", (): void => {
    const beat = (name: string, arrives: number) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "ball", half: SMALL, mass: 0.2, at: START })],
      statements: [AutoMovieMotionThrowing.throwObject({
        ...THROW, delivery: { type: "instant", id: "throws/goes/high" }, guides: [], returns: [],
        goes: { beats: [beat("leaves", 0.6), beat("high", 0.35)], contacts: [], balanced: [] },
      })],
    });
    for (const [name, second] of [["goes/high", 0.95], ["release", 0.95], ["arrival", 1.55]] as const) assertNear(played.second(`throws/${name}`), second, name);
    assertNear(distanceOf(played.frame("ball", "middle", 1.55).position, TARGET), 0, "target");
  });

  test.each([null, 0.4])("a flying thing is met where it flies and drawn with the catch, lasts %s", (lasts): void => {
    const met: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0.7 };
    const drawn: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.55 };
    // A ball dropped beside the bar has room to fall past its solid end.
    const offset = { x: lasts === null ? 0 : 0.06, y: 0, z: 0 };
    const speed: IAutoMovieVector3 = { x: 0, y: 2, z: -2 };
    /** Where it flies, so that it comes to the place of the catch after 0.6 s. */
    const flies = (second: number): IAutoMovieVector3 => {
      const before: number = 0.6 - second;
      return { x: 0, y: met.y - speed.y * before + (9.81 * ((0.6 * 0.6) - (second * second))) / 2, z: met.z - speed.z * before };
    };
    const played = playActs({
      seconds: 1.3, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "ball", half: SMALL, mass: 0.2, at: flies(0), velocity: speed })],
      statements: [AutoMovieMotionThrowing.catchObject({
        id: "catches", from: STAGE_START, goes: null, arrives: 0.6, loads: 0.1, lasts, stance: UNSTATED,
        holds: [{ grip: { a: lasts === null ? onPart("arm", "tip") : shifted(onPart("arm", "tip"), offset), b: middle, hold: OPEN }, closes: null }],
        gives: { end: middle, target: worldAt(drawn), arrives: 0.3, stance: UNSTATED },
      })],
    });
    for (const [name, second] of [["contact", 0.6], ["closed", 0.7], ["end", 0.9]] as const) assertNear(played.second(`catches/${name}`), second, name);
    for (const second of [0.2, 0.4, 0.6]) assertNear(distanceOf(played.frame("ball", "middle", second).position, flies(second)), 0, `it flies at ${second}`);
    const contact = played.second("catches/contact");
    const incoming = played.reader.read({ second: contact, side: "left", rates: true }).bodies[1];
    const caught = played.reader.read({ second: contact, side: "right", rates: true }).bodies[1];
    assert.ok(incoming?.type === "present" && incoming.velocities && caught?.type === "present" && caught.velocities);
    const grip = (time: number) => AutoMovieGeometryRigidTransform.prepareCompose(played.frame("arm", "tip", time))({ position: offset, rotation: LEVEL }).position;
    const tip = grip(contact);
    const after = grip(contact + 0.00001);
    for (const [axis, key] of (["x", "y", "z"] as const).entries()) {
      assertNear(incoming.velocities[axis]!, speed[key] - (key === "y" ? 9.81 * 0.6 : 0), `flight along ${key}`, 0.001);
      assertNear(caught.velocities[axis]!, (after[key] - tip[key]) / 0.00001, `held speed along ${key}`, 0.02);
    }
    if (lasts !== null) {
      assertNear(played.second("catches/leaves"), 1.1, "hold lasts from closure");
      for (const side of ["left", "right"] as const) {
        const leaving = played.reader.read({ second: played.second("catches/leaves"), side, rates: true }).bodies[1];
        assert.ok(leaving?.type === "present" && leaving.velocities);
        for (const speed of leaving.velocities.slice(0, 3)) assertNear(speed, 0, `dropped from rest on the ${side}`, 0.001);
      }
      assertNear(played.frame("ball", "middle", 1.3).position.y, drawn.y - 9.81 * 0.2 * 0.2 / 2, "falls after release");
    }
    for (const second of [0.6, 0.75, 0.9, lasts === null ? 1.3 : 1.1]) assertNear(distanceOf(played.frame("ball", "middle", second).position, grip(second)), 0, `it is held at ${second}`);
    assertNear(distanceOf(played.frame("ball", "middle", 0.9).position, drawn), 0, "drawn");
    assertJoined(played, "arm", [null, "tip"], ["catches/contact", "catches/closed", "catches/end"]);
    assertJoined(played, "ball", [null], ["catches/contact", "catches/closed", "catches/end"]);
  });

  test.each([0.45, 0.5])("an interrupted draw releases the catch in motion, bar length %s", (length) => {
    const offset = { x: 0.06, y: 0, z: 0 };
    const played = playActs({
      seconds: 1, gravity: 0,
      bodies: [
        placeReacher({ id: "arm", length, at: { x: 0, y: 0, z: 0 } }),
        placeBox({ id: "ball", half: SMALL, mass: 0.2, at: { x: 0, y: 0.9, z: 1.3 }, velocity: { x: 0, y: 0, z: -1 } }),
      ],
      statements: [
        { type: "instant", id: "cut", at: { type: "second", second: 0.75 } },
        AutoMovieMotionThrowing.catchObject({
          id: "catches", from: STAGE_START, until: { type: "instant", id: "cut" }, goes: null,
          arrives: 0.6, loads: 0.1, lasts: null, stance: UNSTATED,
          holds: [{ grip: { a: shifted(onPart("arm", "tip"), offset), b: middle, hold: OPEN }, closes: null }],
          gives: { end: middle, target: worldAt({ x: 0, y: 0.85, z: 0.55 }), arrives: 0.3, stance: UNSTATED },
        }),
      ],
    });
    assertMovingCut(played, "arm", "tip", 0.75);
    const contact = played.motion.relations.find(({ statement }) => statement.path[0] === "catches");
    assert.ok(contact);
    assertNear(contact.interval.start, 0.6, "catch");
    assertNear(contact.interval.end, 0.75, "grip is interrupted");
    const caught = played.frame("ball", "middle", 0.75, "left").position;
    assertNear(distanceOf(caught, played.frame("ball", "middle", 0.75).position), 0, "ball joins");
    const free = played.reader.read({ second: 0.75, side: "right", rates: true }).bodies[1];
    assert.ok(free?.type === "present" && free.velocities);
    assert.ok(free.velocities[2]! < -0.01, "ball continues along the draw");
    const flown = played.frame("ball", "middle", 0.85).position;
    for (const [index, axis] of (["x", "y", "z"] as const).entries())
      assertNear(flown[axis], caught[axis] + 0.1 * free.velocities[index]!, `coasts along ${axis}`);
  });

  test.each([0.45, 0.5])("an interruption while opening the hand leaves the throw in flight, bar length %s", (length) => {
    const start = reacherTip(length, { turn: 0, lift: 40, bend: -80 });
    const played = playActs({
      seconds: 1.8,
      bodies: [placeReacher({ id: "arm", length, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "ball", half: SMALL, mass: 0.2, at: start })],
      statements: [
        { type: "instant", id: "cut", at: { type: "second", second: 1.025 } },
        AutoMovieMotionThrowing.throwObject({
          ...THROW, delivery: 0.4, goes: null, guides: [], returns: [], until: { type: "instant", id: "cut" },
          leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0.5, z: 2 } }, speedTolerance: 0.1 },
          opens: { bends: [{ coordinate: { body: "arm", of: "turn" }, value: 15 }], arrives: 0.25 },
        }),
      ],
    });
    assertMovingCut(played, "arm", "tip", 1.025);
    assert.ok(played.value("arm", "turn", 1.15) < 14.5, "hand stopped short of its opening angle");
    const released = played.frame("ball", "middle", 0.9).position;
    for (const time of [1.025, 1.1]) {
      const dt = time - 0.9;
      const position = played.frame("ball", "middle", time).position;
      assertNear(position.z, released.z + 2 * dt, "forward flight");
      assertNear(position.y, released.y + 0.5 * dt - 9.81 * dt ** 2 / 2, "vertical flight");
    }
  });

  test("throwObject covers opens members and speed leaves", (): void => {
    const played = playActs({
      seconds: 1.8,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "ball", half: SMALL, mass: 0.2, at: START })],
      statements: [AutoMovieMotionThrowing.throwObject({
        ...THROW, delivery: 0.4, goes: null, guides: [], returns: [],
        leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0.5, z: 2 } }, speedTolerance: 0.1 },
        opens: { bends: [{ coordinate: { body: "arm", of: "turn" }, value: 15 }], arrives: 0.25 },
      })],
    });
    const release = played.second("throws/release");
    assertNear(release, 0.9, "release");
    for (const [body, part] of [["arm", "tip"], ["ball", "middle"]] as const)
      assertJoined(played, body, [null, part], ["throws/release"]);
    // A stated departure speed applies on the free side. The held side follows the tip.
    const held = played.reader.read({ second: release, side: "left", rates: true }).bodies[1];
    assert.ok(held?.type === "present" && held.velocities);
    const tip = played.frame("arm", "tip", release, "left").position;
    const before = played.frame("arm", "tip", release - 0.00001).position;
    assertNear(distanceOf(played.frame("ball", "middle", release, "left").position, tip), 0, "in the hand at release");
    for (const [axis, key] of (["x", "y", "z"] as const).entries())
      assertNear(held.velocities[axis]!, (tip[key] - before[key]) / 0.00001, `incoming grip speed along ${key}`, 0.02);
    const free = played.reader.read({ second: release, side: "right", rates: true }).bodies[1];
    assert.ok(free?.type === "present" && free.velocities);
    const [x, y, z] = free.velocities;
    assertNear(distanceOf({ x: x!, y: y!, z: z! }, { x: 0, y: 0.5, z: 2 }), 0, "world velocity at release", 0.1);
    assertNear(played.frame("ball", "middle", 1.1).position.z, played.frame("ball", "middle", 0.9).position.z + 2 * 0.2, "speed leaves along Z", 0.03);
    assertNear(played.value("arm", "turn", 1.15), 15, "opens bend after release", 1);
  });

  test("catchObject covers goes course, finite lasts, closing members, gives: null, and stated stance", (): void => {
    const met: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0.7 };
    const speed: IAutoMovieVector3 = { x: 0, y: 0, z: -0.3 };
    const startBall: IAutoMovieVector3 = { x: met.x, y: met.y, z: met.z - speed.z * 0.6 };
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const jawRig: IAutoMovieRig = {
      type: "rig", id: "jaw",
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        { id: "bed", mass: null, solids: [] },
        {
          id: "finger", mass: { mass: 0.1, centre: origin, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: origin },
          solids: [{ kind: "box", id: "hull", material: "steel", halfExtents: { x: 0.01, y: 0.05, z: 0.15 }, transform: { position: { x: 0.01, y: 0, z: 0 }, rotation: still } }],
        },
      ],
      joints: [{
        id: "slide", parent: "bed", child: "finger", frame: { position: origin, rotation: still },
        motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 0.12 }, rest: 0.09 }] },
      }],
    };
    const beat = (name: string, arrives: number) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });
    const played = playActs({
      seconds: 1.25, gravity: 0,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: origin }),
        placeBox({ id: "ball", half: SMALL, mass: 0.2, at: startBall, velocity: speed }),
        { id: "jaw", rig: jawRig, fixed: true, start: { in: { type: "world" }, place: { position: met, rotation: still } } },
      ],
      statements: [AutoMovieMotionThrowing.catchObject({
        id: "catches", from: STAGE_START,
        goes: { beats: [beat("steps", 0.4), beat("plants", 0.2)], contacts: [], balanced: [] },
        arrives: { type: "instant", id: "catches/goes/plants" }, loads: 0.1, lasts: 0.4,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt(origin) }] },
        holds: [{
          grip: { a: shifted(onPart("arm", "tip"), { y: 0.06 }), b: middle, hold: OPEN },
          closes: {
            on: { bodies: ["ball"] }, depth: 0.001, opens: [{ coordinate: { body: "jaw", of: "slide" }, value: 0.09, spread: 0.001 }],
            members: [{ solid: { body: "jaw", part: "finger" }, by: [{ body: "jaw", of: "slide" }], later: 0, spread: 0.002 }],
            parts: null,
          },
        }],
        gives: null,
      })],
    });
    assertRootBearing(played, "catches", "arm", 0);
    assertNear(played.second("catches/contact"), 0.6, "contact driven by goes beat");
    assertNear(played.second("catches/closed"), 0.7, "closed");
    assertNear(played.second("catches/end"), 0.7, "end equals closed when gives is null");
    assertNear(played.second("catches/leaves"), 1.1, "finite lasts leaves at closed + 0.4");
    for (const second of [0.6, 0.85, 1.05]) {
      assertNear(distanceOf(played.frame("ball", "middle", second).position, played.frame("arm", "tip", second).position), 0.06, `held during finite lasts at ${second}`, 0.002);
    }
    assertNear(played.value("jaw", "slide", 0.85), SMALL.x, "closing member meets ball surface", 0.003);
  });
});
