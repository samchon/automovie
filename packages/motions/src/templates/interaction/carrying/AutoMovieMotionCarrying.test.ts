import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieInstantNamed, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { walkerHips } from "../../../internal/test/staging/walkerHips";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionGrappling } from "../grappling/AutoMovieMotionGrappling";
import { AutoMovieMotionHandling } from "../handling/AutoMovieMotionHandling";
import { AutoMovieMotionCarrying } from "./AutoMovieMotionCarrying";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

const { compiler } = useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const member = () => placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 } });
const bent = {
  ...UNSTATED, joints: [{
    body: "member", ramp: 0.7, pace: { type: "keyed" as const },
    keys: [{ before: 0, values: [{ of: "bend", value: -60 }] }] as const,
  }],
};
const LEVEL: IAutoMovieDirections = { turnX: { type: "held", value: 0 }, turnY: { type: "held", value: 0 }, turnZ: { type: "held", value: 0 } };
const HEIGHT: number = 0.52;
const table = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });
const ground = placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const arms = [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeReacher({ id: "other", length: 0.5, at: { x: 0, y: 0, z: 1.3 }, facing: 180 })];
const cube = (id: string, at: IAutoMovieVector3) => placeBox({ id, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at });
const beside = (body: string, part: string | undefined, position: IAutoMovieVector3): IAutoMovieFrameOffset => ({ type: "offset", from: onPart(body, part), by: { position, rotation: turnedBy("y", 0) } });

/** Each of two holders takes the load at its own side of the top. */
const SIDES: readonly (readonly [string, number])[] = [["arm", -0.03], ["other", 0.03]];
const grip = (holder: string, z: number, lead?: number) => ({ a: onPart(holder, "tip"), b: beside("load", "top", { x: 0, y: 0, z }), hold: OPEN, ...(lead === undefined ? {} : { lead }) });
const instant = (id: string): IAutoMovieInstantNamed => ({ type: "instant", id });

function walkWithLoad(props: Parameters<typeof playActs>[0]): ReturnType<typeof playActs> {
  const { played, errors } = drawActs(props);
  const { motion } = played;
  const cuts = motion.instants
    .filter(({ statement }) => statement.path.at(-1) === "end")
    .map(({ statement, second }) => [statement.path.join("/"), second]);
  const tails = motion.bodies
    .filter(({ id }) => id === "load" || id === "walker")
    .map(({ id, placements }) => {
      const last = placements.at(-1)!;
      const curve = motion.curves[last.place]!;
      return { id, interval: last.interval, cuts: [...curve.times.slice(-4)], z: [...curve.coefficients.slice(-24)] };
    });
  assert.deepEqual(errors, [], JSON.stringify({ cuts, tails, errors: errors.map(({ reason }) => reason) }));
  return played;
}

/** Wherever a foot lands or leaves, trunk and load go on at their speed, and no foot jumps. */
function assertStepsJoin(played: ReturnType<typeof playActs>, seconds: number): void {
  const ground = played.motion.bodies.findIndex(({ id }) => id === "ground");
  const joins = new Set(played.motion.relations
    .filter(({ a, b }) => [a, b].some((side) => side.type === "fixed" && side.body === ground))
    .flatMap(({ interval }) => [interval.start, interval.end])
    .filter((second) => second > 0.001 && second < seconds - 0.001));
  assert.ok(joins.size >= 8, `contact changes at ${[...joins]}`);
  // One two-second pass. The four legs land half a second apart and stand for 1.6 s.
  // Check the incoming and outgoing partial stances as well as the complete ones.
  const expected = [
    ["foot0", 0, 0.1], ["foot0", 0.5, 2.1], ["foot0", 2.5, 3.5],
    ["foot1", 0, 1.1], ["foot1", 1.5, 3.1],
    ["foot2", 0, 1.6], ["foot2", 2, 3.5],
    ["foot3", 0, 0.6], ["foot3", 1, 2.6], ["foot3", 3, 3.5],
  ] as const;
  const walker = played.motion.bodies.findIndex(({ id }) => id === "walker");
  const contacts = played.motion.relations.flatMap(({ a, b, interval }, index) =>
    a.type === "fixed" && a.body === ground && b.type === "fixed" && b.body === walker
      ? [{ site: played.motion.bodies[walker]!.rig.rig.sites?.[b.site]?.id, interval, index }] : []);
  assert.equal(contacts.length, expected.length);
  for (const [foot, start, end] of expected) {
    const contact = contacts.find(({ site, interval }) => site === foot && Math.abs(interval.start - start) < 0.001);
    assert.ok(contact, foot + " touches at " + start);
    assertNear(contact.interval.end, end, foot + " leaves");
    for (const [second, active] of [[contact.interval.start, "right"], [contact.interval.end, "left"]] as const) {
      if (second === 0 || second === played.motion.interval.end) continue;
      for (const side of ["left", "right"] as const)
        assert.equal(played.reader.read({ second, side }).relations.includes(contact.index), side === active, foot + " " + side + " " + second);
    }
  }
  for (const second of joins) {
    for (const [body, part] of [["walker", null], ["load", "top"], ...[0, 1, 2, 3].map((leg) => ["walker", `foot${leg}`] as const)] as const) {
      const [before, behind] = (["left", "right"] as const).map((side) => played.frame(body, part, second, side));
      assertNear(distanceOf(before!.position, behind!.position), 0, `${body} ${part} at ${second}`);
      assertNear(AutoMovieGeometryQuaternion.angle(before!.rotation, behind!.rotation), 0, `${body} ${part} turns at ${second}`, Math.PI / 360);
    }
    for (const [body, part] of [["walker", null], ["load", "top"]] as const) {
      const [before, behind] = (["left", "right"] as const).map((side) => velocityAt(played, body, part, second, side));
      assertNear(distanceOf(before!, behind!), 0, `${body} keeps its speed at ${second}`);
    }
  }
}

describe("Loads that several holders move", (): void => {
  test("a load slides along the surface and takes both holders along", (): void => {
    const before: readonly IAutoMovieStagingStatement[] = [
      AutoMovieMotionContact.rest({ id: "waits", from: STAGE_START, a: onPart("table", "top"), b: onPart("load", "bottom"), lasts: instant("slides/begin"), stance: UNSTATED }),
      ...SIDES.map(([holder, z]) => AutoMovieMotionContact.hold({ ...grip(holder, z, 0), id: `takes-${holder}`, from: STAGE_START, arrives: 0.9, lasts: instant("slides/begin"), stance: UNSTATED })),
    ];
    const played = playActs({
      seconds: 1.8, bodies: [...arms, table, cube("load", { x: 0, y: 0.64, z: 0.65 })],
      statements: [...before, AutoMovieMotionCarrying.slideOnSurface({
        id: "slides", from: { ...STAGE_START, offset: 1 }, grips: SIDES.map(([holder, z]) => grip(holder, z, 0)), lasts: 0.8, stance: UNSTATED,
        surface: { a: onPart("table", "top"), b: onPart("load", "bottom"), hold: { x: { type: "open" }, z: { type: "open" } } },
        way: { points: [{ place: { x: 0.15, y: 0, z: -0.05 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
    });
    assertNear(played.second("slides/end"), 1.8, "end");
    // The grips and the surface of the act take over from the statements before it.
    for (const [body, part] of [["arm", "tip"], ["other", "tip"], ["load", "top"]] as const) {
      assertActJoins(played, body, [null, part], ["slides/begin"]);
      for (const [second, side] of [[1, "left"], [1, "right"], [1.8, "left"]] as const)
        assertNear(distanceOf(velocityAt(played, body, part, second, side), ORIGIN), 0, `${body} lies still at ${second} from the ${side}`);
    }
    assertNear(distanceOf(played.frame("load", null, 1.8, "left").position, { x: 0.15, y: 0.64, z: 0.6 }), 0, "place");
    for (const second of [1, 1.4, 1.8]) {
      const { x, y, z } = played.frame("load", null, second, "left").position;
      assertNear(y, 0.64, `it stays on the surface at ${second}`);
      for (const [holder, along] of SIDES) assertNear(distanceOf(played.frame(holder, "tip", second, "left").position, { x, y: y + 0.04, z: z + along }), 0, `${holder} at ${second}`);
    }
  });

  test("two holders lift a load, keep it level, set it down and come back each in its time", (): void => {
    const carried: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.65 };
    const back = (holder: string, z: number, arrives: number) => ({ end: onPart(holder, "tip"), target: worldAt({ x: 0, y: 0.95, z }), arrives, stance: UNSTATED });
    const played = playActs({
      seconds: 4, bodies: [...arms, table, cube("load", { x: 0, y: 0.64, z: 0.65 })],
      statements: [
        AutoMovieMotionGrappling.hold({
          id: "joins", from: STAGE_START, holds: [{ grip: grip("other", 0.03, 0), closes: null }], arrives: instant("lifts/contact"), loads: instant("lifts/lifts"), lasts: instant("sets/leaves"), stance: UNSTATED, returns: [back("other", 0.8, 0.7)],
        }),
        AutoMovieMotionHandling.pickUp({
          id: "lifts", from: STAGE_START, support: { a: onPart("table", "top"), b: onPart("load", "bottom"), clear: 0.05 },
          grip: grip("arm", -0.03), arrives: 1, loads: 0.1, closes: null, stance: UNSTATED, stays: 0, holds: instant("sets/leaves"),
          carry: { end: onPart("load", "middle"), target: worldAt(carried), hold: LEVEL, arrives: 0.7, stance: UNSTATED },
        }),
        AutoMovieMotionHandling.putDown({
          id: "sets", from: instant("lifts/end"), grip: null, place: { a: beside("table", "top", { x: 0.1, y: 0, z: 0 }), b: onPart("load", "bottom"), clear: 0.05 },
          arrives: 0.8, releases: 0.1, opens: null, stays: null, stance: UNSTATED, returns: back("arm", 0.5, 0.5),
        }),
      ],
    });
    const seconds: readonly (readonly [string, number])[] = [["lifts/contact", 1], ["lifts/lifts", 1.1], ["lifts/end", 1.8], ["sets/contact", 2.6], ["sets/leaves", 2.7], ["sets/end", 3.2], ["joins/end", 3.4]];
    const trace = [1, 1.1, 1.4, 1.8, 2.2, 2.6, 2.65, 2.7, 3.2, 3.4, 4].map((at) => {
      const sides = (["left", "right"] as const).map((side) => [
        ...SIDES.map(([holder]) => played.frame(holder, "tip", at, side).position),
        played.frame("load", "top", at, side).position,
        played.frame("load", null, at, side).position,
      ]);
      return [at, ...sides];
    });
    const detail = JSON.stringify({
      trace,
      spans: played.motion.bodies.find(({ id }) => id === "load")!.placements.map(({ interval, place }) => [interval, [...played.motion.curves[place]!.times]]),
      contacts: played.motion.relations.map(({ statement, interval }) => [statement.path.join("/"), interval]),
      knots: played.motion.bodies.map(({ id, coordinates }) => [id, [...coordinates].map((number) =>
        number < 0 ? [] : [...played.motion.curves[number]!.times].filter((time) => time >= 2.6))]),
    });
    for (const [name, second] of seconds) assertNear(played.second(name), second, name);
    assertNear(distanceOf(played.frame("load", "middle", 1.8).position, carried), 0, "it is carried");
    assertNear(Math.abs(played.frame("load", null, 1.8).rotation.w), 1, "it is level", 1e-4);
    for (const second of [1, 1.4, 1.8, 2.2, 2.7]) {
      const ends = SIDES.map(([holder]) => played.frame(holder, "tip", second, "left").position);
      const [near = ORIGIN, far = ORIGIN] = ends;
      assertNear(distanceOf(near, far), 0.06, `both keep their places at ${second}, ${detail}`, 0.002);
      const top: IAutoMovieVector3 = played.frame("load", "top", second, "left").position;
      assertNear(distanceOf({ x: (near.x + far.x) / 2, y: (near.y + far.y) / 2, z: (near.z + far.z) / 2 }, top), 0, `the load is between them at ${second}`);
    }
    for (const second of [2.6, 3.4, 4]) assertNear(distanceOf(played.frame("load", null, second).position, { x: 0.1, y: 0.64, z: 0.65 }), 0, `it lies at ${second}, ${detail}`);
    assertNear(distanceOf(played.frame("arm", "tip", 3.2).position, { x: 0, y: 0.95, z: 0.5 }), 0, "the first holder comes back");
    assertNear(distanceOf(played.frame("other", "tip", 3.4).position, { x: 0, y: 0.95, z: 0.8 }), 0, "the second holder comes back");
  });

  test("a load turns with the body that holds it", (): void => {
    const played = playActs({
      seconds: 1, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 }), cube("load", { x: 0, y: HEIGHT + 0.25, z: 0.2 })],
      statements: [AutoMovieMotionCarrying.turn({
        id: "turns", from: STAGE_START, arrives: 1, balanced: ["walker", "load"], grips: [{ a: beside("walker", undefined, { x: 0, y: 0.25, z: 0.2 }), b: onPart("load"), lead: 1 }],
        pivots: walkerHips(4).map(({ x, z }, leg) => ({ a: beside("ground", "top", { x, y: 0, z }), b: onPart("walker", `foot${leg}`) })),
        faces: { frame: onPart("walker"), in: { type: "world" }, facing: 12, spread: { distance: 0.01, angle: 0.5 } },
      })],
    });
    assertNear(played.second("turns/end"), 1, "end");
    const load = played.frame("load", null, 1, "left");
    const trunk = played.frame("walker", null, 1, "left");
    assertNear((2 * AutoMovieGeometryMath.atan2(load.rotation.y, load.rotation.w) * 180) / Math.PI, 12, "facing of the load", 0.51);
    assertNear(AutoMovieGeometryMath.hypot(load.position.x - trunk.position.x, load.position.z - trunk.position.z), 0.2, "distance from the trunk");
  });

  test.each(["carry", "carryHang", "carry what another statement holds"] as const)("%s: a load that hangs from a walker goes along and stays level", (act): void => {
    const speed: number = 0.24;
    const isOutside: boolean = act === "carry what another statement holds";
    const { steps, seconds } = walkerSteps({ legs: 4, height: HEIGHT, speed, passes: 1 });
    const start: IAutoMovieVector3 = { x: 0, y: HEIGHT + 0.21, z: 0.2 };
    const hung = { a: beside("walker", undefined, { x: 0, y: 0.25, z: 0.2 }), b: onPart("load", "top"), hold: OPEN, lead: 1 };
    const level = { end: onPart("load"), target: { type: "world" as const }, arrives: 0, stance: UNSTATED, hold: { ...LEVEL, x: { type: "open" as const }, y: { type: "open" as const }, z: { type: "open" as const } } };
    const base = { id: "goes", from: STAGE_START };
    const played = walkWithLoad({
      seconds, bodies: [
        ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed }),
        placeBox({ id: "load", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: start, velocity: { x: 0, y: 0, z: speed } }),
        ...(isOutside ? [member()] : []),
      ],
      statements: act === "carryHang"
        ? [AutoMovieMotionCarrying.carryHang({ ...base, loads: [{ grip: hung, place: level, limb: null }], moves: { type: "walks", steps } })]
        : [
          ...(isOutside ? [AutoMovieMotionContact.hold({ ...hung, id: "external", from: STAGE_START, lasts: instant("goes/end"), stance: UNSTATED })] : []),
          AutoMovieMotionCarrying.carry({ ...base, grips: isOutside ? [] : [hung], steps, keeps: isOutside ? { ...level, arrives: 0.8, stance: bent } : level, arrival: null }),
        ],
    });
    assertNear(played.second("goes/end"), seconds, "end");
    if (isOutside) assertNear(played.value("member", "bend", 0.8), -60, "stance as the load is level", 0.5);
    assertStepsJoin(played, seconds);
    const grips = played.motion.relations.filter(({ b }) =>
      b.type === "fixed" && played.motion.bodies[b.body]?.id === "load");
    assert.equal(grips.length, 1);
    const [grasp] = grips;
    assert.ok(grasp);
    assert.equal(grasp.statement.path.join("/"), isOutside ? "external/way/holds" : "goes/way/grips0/way/holds");
    assertNear(grasp.interval.start, 0, "the grip precedes the first landing");
    assertNear(grasp.interval.end, 3.5, "the grip spans all four legs");
    const detail: string = JSON.stringify({
      placement: played.motion.bodies.filter(({ id }) => id === "walker" || id === "load")
        .map(({ id, placements }) => [id, ...placements.map(({ interval, place }) => [interval, [...played.motion.curves[place]!.times]])]),
      positions: [0, 0.25, 0.5, 0.7, 0.75, 1, 1.4, 2.2, seconds].map((time) =>
        [time, played.frame("walker", null, time).position, played.frame("load", null, time).position, played.frame("load", "top", time).position]),
    });
    for (const second of [0, 0.7, 1.4, 2.2]) {
      const { position, rotation } = played.frame("load", null, second);
      assertNear(distanceOf(position, { ...start, z: start.z + speed * second }), 0, `load at ${second}, ${detail}`, 0.003);
      assertNear(Math.abs(rotation.w), 1, `level at ${second}`, 1e-4);
    }
  });

  test("one load is kept at its place and another one hangs from a stated limb", (): void => {
    const tip: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const place: IAutoMovieVector3 = { x: -0.2, y: 0.8, z: 0.6 };
    const hung = (holder: string, load: string, lead?: number) => ({ a: onPart(holder, "tip"), b: onPart(load, "top"), hold: OPEN, ...(lead === undefined ? {} : { lead }) });
    const played = playActs({
      seconds: 1.5,
      bodies: [
        ground, placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeReacher({ id: "other", length: 0.5, at: { x: 1, y: 0, z: 0 } }),
        cube("kept", { ...tip, y: tip.y - 0.04 }), cube("hanging", { x: 1, y: tip.y - 0.04, z: tip.z }), cube("foot", { x: 0.5, y: 0.04, z: 0 }),
      ],
      statements: [AutoMovieMotionCarrying.carryHang({
        id: "holds", from: STAGE_START,
        moves: { type: "stands", bears: { ends: [{ a: beside("ground", "top", { x: 0.5, y: 0, z: 0 }), b: onPart("foot", "bottom") }], lasts: 1.5, balanced: [], pose: UNSTATED } },
        loads: [
          { grip: hung("arm", "kept"), place: { end: onPart("kept", "middle"), target: worldAt(place), arrives: 0.8, stance: UNSTATED }, limb: null },
          { grip: hung("other", "hanging", 1), place: null, limb: { arrives: 0.8, bends: [{ coordinate: { body: "other", of: "lift" }, value: 20 }, { coordinate: { body: "other", of: "bend" }, value: -40 }] } },
        ],
      })],
    });
    assertNear(played.second("holds/end"), 1.5, "end");
    const straight: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 20, bend: -40 });
    for (const second of [0.8, 1.2, 1.5]) {
      assertNear(distanceOf(played.frame("kept", "middle", second, "left").position, place), 0, `the first load at ${second}`);
      // Half a degree at each of two joints moves the end of a metre by less than two centimetres.
      assertNear(distanceOf(played.frame("hanging", "top", second, "left").position, { ...straight, x: straight.x + 1 }), 0, `the second load at ${second}`, 0.02);
    }
  });

  test.each([[0, "weight"], [0.4, "weight"], [0, "unloaded"]] as const)("slideOnSurface covers load, friction %d, %s, stated stance, and empty grips", (friction, support): void => {
    const played = playActs({
      seconds: 0.8, bodies: [table, cube("load", { x: 0, y: 0.64, z: 0.65 })],
      onStaging: (staging) => {
        const loads = compiler().staging.loads({ staging, second: 0.4, side: "right" });
        assert.ok(loads.success);
        const motion = compiler().staging.motion({ staging });
        assert.ok(motion.success);
        const path = "slides/way/slides/way/touches";
        const surface = loads.value[motion.value.relations.findIndex(({ statement }) => statement.path.join("/") === path)];
        // At mid-slide acceleration is zero. With no hand pushing, there can
        // be neither a friction force nor a deficit in the vertical support.
        if (friction || support === "unloaded") {
          assert.deepEqual(surface, { type: "unknown", missing: "contacts that can bear what relation " + path + " holds" });
        } else {
          assert.ok(surface?.type === "loaded", JSON.stringify(loads.value));
          assertNear(surface.force.y, 2.943, "the surface carries the whole weight");
          assertNear(surface.force.x, 0, "no friction");
        }
      },
      statements: [AutoMovieMotionCarrying.slideOnSurface({
        id: "slides", from: STAGE_START, grips: [], lasts: 0.8,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("table"), on: worldAt({ x: 0, y: 0.3, z: 0.65 }) }] },
        surface: {
          a: onPart("table", "top"), b: onPart("load", "bottom"),
          hold: { x: { type: "open" }, z: { type: "open" } },
          load: support === "weight" ? { type: "share", share: 1 } : { type: "force", normal: 0 }, friction,
        },
        way: { points: [{ place: { x: 0.12, y: 0, z: 0 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
    });
    assertNear(played.second("slides/end"), 0.8, "end");
    assertNear(distanceOf(played.frame("load", null, 0.8, "left").position, { x: 0.12, y: 0.64, z: 0.65 }), 0, "slid with load, friction, stance, and empty grips");
  });

  test("turn covers in-between motion, empty grips, and a second holder", (): void => {
    const turn = (delay: number) => playActs({
      seconds: 1, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionCarrying.turn({
        id: "turns", from: STAGE_START, arrives: 1, balanced: ["walker"], grips: [],
        ...(delay === 0 ? {} : { approach: { from: { ...STAGE_START, offset: delay } } }),
        pivots: walkerHips(4).map(({ x, z }, leg) => ({ a: beside("ground", "top", { x, y: 0, z }), b: onPart("walker", `foot${leg}`) })),
        faces: { frame: onPart("walker"), in: { type: "world" }, facing: 12, spread: { distance: 0.01, angle: 0.5 } },
      })],
    });
    const emptyGrips = turn(0);
    const yawAt = (played: typeof emptyGrips, second: number): number => {
      const { y, w } = played.frame("walker", null, second, "left").rotation;
      return (2 * AutoMovieGeometryMath.atan2(y, w) * 180) / Math.PI;
    };
    assert.ok(yawAt(emptyGrips, 0.5) > 2 && yawAt(emptyGrips, 0.5) < 10, "walker turns smoothly in between");
    assertNear(yawAt(emptyGrips, 1), 12, "walker reaches target facing", 0.51);
    const delayed = turn(0.5);
    assertNear(yawAt(delayed, 0.5), 0, "the approach starts half a second later", 0.5);
    assert.ok(yawAt(delayed, 0.75) > 2 && yawAt(delayed, 0.75) < 10);
    assertNear(yawAt(delayed, 1), 12, "the delayed approach has the same deadline", 0.5);
    // Balance can translate the trunk while its heading stays fixed. Compare the flank with
    // the trunk centre and check the heading independently on both sides of the start.
    for (const [played, second, sides] of [[emptyGrips, 0, ["right"]], [delayed, 0.5, ["left", "right"]]] as const) for (const side of sides) {
      const dt = side === "left" ? -1e-6 : 1e-6;
      const yawRate = (yawAt(played, second + dt) - yawAt(played, second)) / dt;
      const sway = velocityAt(played, "walker", null, second, side);
      const flank = velocityAt(played, "walker", "flank0", second, side);
      assertNear(distanceOf(flank, sway), 0, `the flank follows the centre at ${second} from the ${side}`);
      assertNear(yawRate, 0, `the turn sets in from rest at ${second} from the ${side}`);
      for (const leg of [0, 1, 2, 3]) assertNear(distanceOf(velocityAt(played, "walker", `foot${leg}`, second, side), ORIGIN), 0, `foot ${leg} stands at ${second} from the ${side}`);
    }

    const helperStart: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const twoHolders = playActs({
      seconds: 1,
      bodies: [
        ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 }),
        cube("load", { x: 0, y: HEIGHT + 0.25, z: 0.2 }),
        placeReacher({ id: "helper", length: 0.5, at: { x: helperStart.z, y: HEIGHT + 0.29 - helperStart.y, z: 0.2 }, facing: -90 }),
      ],
      statements: [AutoMovieMotionCarrying.turn({
        id: "turns", from: STAGE_START, arrives: 1, balanced: ["walker", "load"],
        grips: [
          { a: beside("walker", undefined, { x: 0, y: 0.25, z: 0.2 }), b: onPart("load"), lead: 1 },
          { a: onPart("helper", "tip"), b: onPart("load", "top"), hold: OPEN, lead: 0 },
        ],
        pivots: walkerHips(4).map(({ x, z }, leg) => ({ a: beside("ground", "top", { x, y: 0, z }), b: onPart("walker", `foot${leg}`) })),
        faces: { frame: onPart("walker"), in: { type: "world" }, facing: 10, spread: { distance: 0.01, angle: 0.5 } },
      })],
    });
    for (const second of [0.5, 1]) {
      assertNear(distanceOf(twoHolders.frame("helper", "tip", second, "left").position, twoHolders.frame("load", "top", second, "left").position), 0, `second holder follows load at ${second}`, 0.005);
    }
  });

  test("carry covers stated arrival, keeps: null, and several holders", (): void => {
    // In 3.5 s the load comes on by 0.49 m, which leaves it within the metre that the helper reaches.
    const speed: number = 0.14;
    const { steps, seconds } = walkerSteps({ legs: 4, height: HEIGHT, speed, passes: 1 });
    const start: IAutoMovieVector3 = { x: 0, y: HEIGHT + 0.21, z: 0.2 };
    const helperStart: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const endMiddle: IAutoMovieVector3 = { x: 0, y: HEIGHT + 0.21, z: 0.2 + speed * seconds };
    const played = walkWithLoad({
      seconds,
      bodies: [
        ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed }),
        placeBox({ id: "load", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: start, velocity: { x: 0, y: 0, z: speed } }),
        placeReacher({ id: "helper", length: 0.5, at: { x: helperStart.z, y: start.y - 0.04 - helperStart.y, z: 0.2 }, facing: -90 }), member(),
      ],
      statements: [AutoMovieMotionCarrying.carry({
        id: "carries", from: STAGE_START, steps, keeps: null,
        grips: [
          { a: beside("walker", undefined, { x: 0, y: 0.25, z: 0.2 }), b: onPart("load", "top"), hold: OPEN, lead: 1 },
          { a: onPart("helper", "tip"), b: onPart("load", "bottom"), hold: OPEN, lead: 0 },
        ],
        arrival: { end: onPart("load", "middle"), target: worldAt(endMiddle), stance: bent },
      })],
    });
    assertNear(played.second("carries/end"), seconds, "end matches steps end");
    for (const second of [0.35, 1.75, 3.25, seconds]) {
      const hand = played.frame("helper", "tip", second, "left").position;
      const bottom = played.frame("load", "bottom", second, "left").position;
      assertNear(distanceOf(hand, bottom), 0, "the helper holds the underside at " + second);
    }
    assertNear(played.value("member", "bend", seconds), -60, "arrival stance", 0.5);
    assertNear(distanceOf(played.frame("load", "middle", seconds, "left").position, endMiddle), 0, "arrival goal met at steps end");
  });

  test("carryHang covers grip: null held by an external statement", (): void => {
    const tip: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const place: IAutoMovieVector3 = { x: -0.15, y: 0.85, z: 0.6 };
    const played = playActs({
      seconds: 1.5,
      bodies: [ground, member(), placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), cube("kept", { ...tip, y: tip.y - 0.04 }), cube("foot", { x: 0.5, y: 0.04, z: 0 })],
      statements: [
        AutoMovieMotionContact.hold({ id: "external", from: STAGE_START, a: onPart("arm", "tip"), b: onPart("kept", "top"), hold: OPEN, lasts: null, stance: UNSTATED }),
        AutoMovieMotionCarrying.carryHang({
          id: "holds", from: STAGE_START,
          moves: { type: "stands", bears: { ends: [{ a: beside("ground", "top", { x: 0.5, y: 0, z: 0 }), b: onPart("foot", "bottom") }], lasts: 1.5, balanced: [], pose: UNSTATED } },
          loads: [{ grip: null, place: { end: onPart("kept", "middle"), target: worldAt(place), arrives: 0.7, stance: bent }, limb: null }],
        }),
      ],
    });
    const grasps = played.motion.relations.filter(({ b }) => b.type === "fixed" && played.motion.bodies[b.body]?.id === "kept");
    assert.deepEqual(grasps.map(({ statement }) => statement.path.join("/")), ["external/way/holds"]);
    for (const [body, part] of [["kept", "top"], ["arm", "tip"]] as const)
      assertActJoins(played, body, [null, part], ["holds/way/places0/arrival"]);
    assertNear(distanceOf(played.frame("kept", "middle", 1.2, "left").position, place), 0, "externally held load kept at place");
    assertNear(played.value("member", "bend", 0.7), -60, "placement stance", 0.5);
    assertNear(distanceOf(played.frame("arm", "tip", 1.2).position, played.frame("kept", "top", 1.2).position), 0, "external grip kept");
  });
});
