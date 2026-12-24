import {
  AutoMovieArchetypeCar,
  AutoMovieArchetypeLadder,
  AutoMovieArchetypePlyoBox,
  AutoMovieArchetypeSeat,
  AutoMovieArchetypeSkateboard,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actingAt, actingDuring, actingEvent, actingOrder } from "../../../../executable/cases/feature/actingCase";
import { barFeatures } from "../../../../executable/cases/feature/barFeatures";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePoint } from "../../../../executable/cases/feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { satDown } from "../../../../executable/cases/internal/satDown";
import { socialActCase } from "../../../../executable/cases/internal/socialActCase";
import { AutoMovieMotionHumanBase as Base, AutoMovieMotionHumanObject } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { humanBaseFilm } from "../../../../internal/test/motions/humanBaseFilm";
import { humanBasePlay } from "../../../../internal/test/motions/humanBasePlay";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { onRails } from "../../../../internal/test/motions/onRails";
import { sailingDeck } from "../../../../internal/test/motions/sailingDeck";

const location = here();
const { carried, filmed, refused } = humanBaseFilm("carried-base", location, motionSession.file());

const BODIES = ["m-average", "f-small"] as const;
type Body = (typeof BODIES)[number];
const SIDES = ["left", "right"] as const;
const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const GRAVITY: number = 9.80665;

/** The axes of a performer who faces +Z, whose left is +X. */
const UP = { x: 0, y: 1, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;
const BEHIND = { x: 0, y: 0, z: -1 } as const;
const LEFT = { x: 1, y: 0, z: 0 } as const;

const ROOT: IMotionFeaturePoint = { type: "root" };
const MASS: IMotionFeaturePoint = { type: "mass" };
const HIPS: IMotionFeaturePoint = { type: "joint", bone: "hips" };
const NECK: IMotionFeaturePoint = { type: "joint", bone: "neck" };
const HANDS = ["leftHand", "rightHand"] as const;
const FEET = ["leftFoot", "rightFoot"] as const;

const other = (side: AutoMovieHumanSide): AutoMovieHumanSide => (side === "left" ? "right" : "left");
const soleOf = (side: AutoMovieHumanSide): IMotionFeaturePoint => ({ type: "socket", socket: side === "left" ? "soleLeft" : "soleRight" });
const palmOf = (side: AutoMovieHumanSide): IMotionFeaturePoint => ({ type: "region", region: side === "left" ? "palmLeft" : "palmRight" });
const share = (from: string, to: string, part: number): IMotionFeatureCase.IShare =>
  ({ type: "share", from: actingEvent(from), to: actingEvent(to), share: part });
const midway = (from: string, to: string): IMotionFeatureCase.IAt => ({ type: "at", instants: [share(from, to, 0.5)] });

/** A point goes this far along a direction between two events. */
const goes = (point: IMotionFeaturePoint, along: IAutoMovieVector3, from: string, to: string, metres: number, slack: number = SITE): IMotionFeaturePromise =>
  ({ type: "travel", point, along, from: actingEvent(from), to: actingEvent(to), minimum: metres - slack, maximum: metres + slack });
const rests = (point: IMotionFeaturePoint, from: string, to: string): IMotionFeaturePromise =>
  ({ type: "travel", point, from: actingEvent(from), to: actingEvent(to), maximum: SITE });
/** These parts touch a thing, or do not. */
const touch = (
  parts: readonly ("leftHand" | "rightHand" | "leftFoot" | "rightFoot" | "seat")[], open: boolean, during: IMotionFeatureCase.Span, on?: string,
): IMotionFeaturePromise[] => parts.map((part) => ({ type: "contact", part, open, during, ...(on === undefined ? {} : { with: on }) }));
/** The trunk leans ahead by this much, its neck seven degrees behind the hips when it is upright. */
const leans = (degrees: number, during: IMotionFeatureCase.Span): IMotionFeaturePromise => ({
  type: "past", as: "share", point: NECK, of: HIPS, along: AHEAD, during,
  minimum: Math.sin((degrees - 13) * Math.PI / 180), maximum: Math.sin((degrees - 1) * Math.PI / 180),
});

const secondOf = (film: IAutoMoviePerformanceReader, name: string): number =>
  film.actions.at(-1)!.instants.find((instant) => instant.name === name)!.filmSecond;
const lengthOf = (film: IAutoMoviePerformanceReader): number => {
  const { interval } = film.actions.at(-1)!;
  return interval.end - interval.start;
};

const CHAIR = { carrier: "chair", point: "seat" } as const;
const SEATING = Base.prepareSeating({ seat: CHAIR, ...satDown.SITTING });
const SAT: IAutoMovieMotionHumanPlay = humanBasePlay(SEATING.operation, SEATING.clock.phases);
const chairs = (measure: IAutoMovieBodyMeasure) => satDown(measure).props;

test("sitDown crosses a leg over the other knee, puts both feet on the rests and reaches for no seat behind its reach", () => {
  for (const body of BODIES) {
    for (const side of SIDES) {
      const knee = { type: "place", name: "segmentSkin", bone: `${other(side)}UpperLeg`, child: `${other(side)}LowerLeg`, inset: 0, outward: { x: 0, y: 0, z: 1 } } as const;
      const crossed = Base.prepareSeating({ seat: CHAIR, ...satDown.SITTING, cross: { side, duration: 1.2, target: knee } });
      assert.deepEqual(carried(`cross-${side}`, body, crossed.operation, crossed.clock.phases, [
        actingOrder("seatContact", "seated", "crossed"),
        ...touch(["seat"], true, actingDuring("seatContact", "end"), "chair"),
        { type: "meet", on: "floor", a: { type: "joint", bone: `${side}Foot` }, b: { type: "joint", bone: `${other(side)}LowerLeg` }, during: actingDuring("crossed", "end"), within: 0.03 },
        rests(soleOf(other(side)), "start", "end"),
        { type: "end", base: "seated" },
      ], { fitted: chairs }), [], `${body}, ${side} leg`);
    }
    const mounted = Base.prepareSeating({ seat: CHAIR, ...satDown.SITTING, footrests: true });
    const width = 0.35;
    const stool = (measure: IAutoMovieBodyMeasure) => [socialActCase.fixture("chair", AutoMovieArchetypeSeat.create({
      location, kind: "barStool", mass: 6, seatHeight: 1.3 * satDown.kneePit(measure), seatWidth: width, footrestDrop: 0.95 * satDown.kneePit(measure),
    }), socialActCase.at(0, 0, -measure.heel - width / 2))];
    assert.deepEqual(carried("footrests", body, mounted.operation, mounted.clock.phases, [
      ...touch(["seat"], true, actingDuring("seatContact", "end"), "chair"),
      ...touch(FEET, false, actingAt("start"), "chair"), ...touch(FEET, true, actingDuring("seated", "end"), "chair"),
      ...SIDES.map((side): IMotionFeaturePromise => ({ type: "travel", measure: "height", point: soleOf(side), from: actingEvent("start"), to: actingEvent("seated"), minimum: 0.05 })),
      { type: "end", base: "seated" },
    ], { fitted: stool }), [], `${body}, footrests`);
    // The same chair a metre and a half farther back.
    const far = (measure: IAutoMovieBodyMeasure) => satDown(measure).props.map((prop) =>
      ({ ...prop, frame: { ...prop.frame, position: { ...prop.frame.position, z: prop.frame.position.z - 1.5 } } }));
    assert.ok(refused("too-far", body, SEATING.operation, SEATING.clock.phases, { fitted: far }), body);
  }
});

test("lap leans on the way down and rests as far as it is told", () => {
  const bearing = humanBasePlay(Base.support<string>({
    contacts: [{ effector: { type: "pelvis" } }, { effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } }], ends: "seated",
  }), [{ name: "bearing", length: 4 }]);
  for (const body of BODIES)
    for (const [lean, rest] of [[25, 0], [50, 20]] as const)
      assert.deepEqual(carried(`lap-${lean}`, body, Base.lap<string>({
        partner: "b", times: { forward: "forward", contact: "contact", seated: "seated" },
        lean: { trunk: { pitch: lean } }, posture: { trunk: { pitch: rest } },
      }), [
        { name: "descent", length: 0.9 }, { name: "forward", length: 0.6 }, { name: "contact", length: 0.5 }, { name: "seated", length: 0.5 },
      ], [
        leans(lean, actingAt("forward")), leans(rest, actingAt("seated")),
        ...touch(["seat"], true, actingDuring("contact", "end"), "b"),
      ], {
        performer: { subject: "a", body, at: { x: 0, y: 0, z: 0.3 } }, fitted: chairs,
        before: [humanBasePlay(Base.stand<string>(), [{ name: "wait", length: 2.6 }])],
        others: [{ performer: { subject: "b", body }, plays: [SAT, bearing] }],
      }), [], `${body}, ${lean} and ${rest} degrees`);
});

test("standUp pushes on the armrests until the seat is free, and turns to the side it is told", () => {
  const armchair = (measure: IAutoMovieBodyMeasure) => satDown(measure, "armchair").props;
  const phases = [{ name: "lean", length: 1 }, { name: "seatOff", length: 1.3 }, { name: "standing", length: 0.4 }];
  const times = { seatOff: "seatOff", standing: "standing" } as const;
  for (const body of BODIES) {
    assert.deepEqual(carried("push-arms", body, Base.standUp<string>({ times, push: "armrests" }), phases, [
      ...touch(HANDS, true, actingAt("seatOff"), "chair"), ...touch([...HANDS, "seat"], false, actingAt("standing", "end")),
      { type: "end", base: "standing" },
    ], { fitted: armchair, before: [SAT] }), [], `${body}, armrests`);
    for (const to of SIDES)
      assert.deepEqual(carried(`rise-${to}`, body, Base.standUp<string>({ times, to }), phases, [
        {
          type: "past", as: "share", point: { type: "joint", bone: "leftUpperArm" }, of: { type: "joint", bone: "rightUpperArm" },
          along: to === "left" ? BEHIND : AHEAD, during: actingAt("end"), minimum: 0.95,
        },
        { type: "end", base: "standing" },
      ], { fitted: chairs, before: [SAT] }), [], `${body}, to the ${to}`);
  }
});

test("scoot shifts to the right as to the left and is refused past the end of the seat", () => {
  const phases = [{ name: "lean", length: 0.3 }, { name: "seatOff", length: 0.6 }, { name: "seatContact", length: 0.3 }];
  const shift = (by: number, side: AutoMovieHumanSide) => Base.scoot<string>({ times: { seatOff: "seatOff", seatContact: "seatContact" }, by, side });
  for (const body of BODIES) {
    for (const [side, by] of [["right", 0.04], ["left", 0.07]] as const)
      assert.deepEqual(carried(`scoot-${side}`, body, shift(by, side), phases, [
        goes(HIPS, LEFT, "start", "end", side === "left" ? by : -by),
        ...touch(["seat"], false, midway("seatOff", "seatContact")), ...touch(["seat"], true, actingDuring("seatContact", "end"), "chair"),
      ], { fitted: chairs, before: [SAT] }), [], `${body}, ${side}`);
    assert.ok(refused("scoot-off", body, shift(1.5, "left"), phases, { fitted: chairs, before: [SAT] }), body);
  }
});

test("the bases that require an entry refuse another one", () => {
  const hold = [{ name: "hold", length: 1 }];
  const seated = Base.requireStationarySeatAndFeet();
  for (const body of BODIES) {
    assert.ok(refused("standing-seated", body, Base.enteredStanding(), hold, { fitted: chairs, before: [SAT] }), `${body} stands on a chair`);
    assert.deepEqual(carried("standing-stands", body, Base.enteredStanding(), hold, [rests(HIPS, "start", "end"), { type: "end", base: "standing" }]), [], body);
    // A seat that creeps along by five millimetres a second is no stationary one.
    const seatHeight = body === "m-average" ? 0.44 : 0.38;
    const stage = (speed: number): humanBaseFilm.IStage => ({
      before: [SAT],
      placement: {
        ...onRails(AutoMovieArchetypeSeat.create({ location, id: "chair", kind: "dining", mass: 5, seatHeight }, 1), location, socialActCase.at(0, 0, 0),
          { type: "translation", frame: socialActCase.at(0, 0, 0), velocity: { x: 0, y: 0, z: speed } }),
        site: "seat", place: ({ x, z }) => ({ performers: [{ subject: "a", body, at: { x, y: 0, z: z + 0.06 } }] }),
      },
    });
    assert.deepEqual(carried("seat-still", body, seated, hold, [rests(HIPS, "start", "end"), { type: "end", base: "seated" }], stage(0)), [], body);
    assert.ok(refused("seat-creeps", body, seated, hold, stage(0.005)), `${body} keeps a seat that moves`);
  }
});

test("prepareSeating sits by its own clock with the lean and the rest it is given", () => {
  for (const body of BODIES) {
    const { clock, operation } = Base.prepareSeating({
      seat: CHAIR, descent: 1.1, forward: 0.7, settle: 0.4, hold: 0.8, lean: { trunk: { pitch: 45 } }, posture: { trunk: { pitch: 15 } },
    });
    assert.deepEqual(carried("seating", body, operation, clock.phases, [
      { type: "last", from: actingEvent("start"), to: actingEvent("seatContact"), minimum: 1.8 - 1e-6, maximum: 1.8 + 1e-6 },
      { type: "last", from: actingEvent("start"), to: actingEvent("end"), minimum: 3 - 1e-6, maximum: 3 + 1e-6 },
      { type: "past", as: "share", point: NECK, of: HIPS, along: AHEAD, during: { type: "at", instants: [{ type: "after", of: actingEvent("start"), seconds: 1.1 }] }, minimum: Math.sin(32 * Math.PI / 180) },
      leans(15, actingAt("seated")),
      ...touch(["seat"], true, actingDuring("seatContact", "end"), "chair"),
    ], { fitted: chairs }), [], body);
  }
});

const SEDAN: AutoMovieArchetypeCar.IParams = {
  id: "car", kind: "sedan", model: "corolla", location, drive: "left", steeringDiameter: 0.37, steeringAngle: 22, pedalTravel: 0.05,
  bonnetSwing: 52, recline: 28, bumpTravel: 0.075, droopTravel: 0.08, seatHeight: 0.28, hipAboveSeat: 0.0975, pedalPlane: 60, seatAft: 0.85,
  frontOverhang: 0.9, steeringRatio: 16, lockTurns: 2.4, bootSwing: 90, wheelDiameter: 0.632, height: 1.445, mass: 1360,
};

test("carEntry takes the driver's seat of a left-hand and a right-hand car, a foot or the seat first", () => {
  for (const body of BODIES)
    for (const drive of SIDES)
      for (const first of ["foot", "seat"] as const) {
        const way = drive === "left" ? 1 : -1;
        const car = AutoMovieMotionHumanObject.prop({
          id: "car", location, subject: AutoMovieArchetypeCar.create({ ...SEDAN, drive }, 3), frame: socialActCase.at(0, 0, 0), fixed: true,
        });
        const { clock, operation } = Base.carEntry({
          seat: AutoMovieMotionHumanObject.prepareSeat("car", "driverSeat"), approach: socialActCase.siteOf("car", "driverSeat"),
          first, settling: 0.4, transfer: 1.8, swing: 1, hold: 0.5,
        });
        assert.deepEqual(carried(`car-${drive}-${first}`, body, operation, clock.phases, [
          actingOrder("leadIn", "seated", "swung"),
          ...touch(["seat"], false, actingAt("start", "leadIn")), ...touch(["seat"], true, actingDuring("seated", "end"), "car"),
          // Either one foot is in the car as the seat takes the weight, or none is.
          ...(first === "foot" ? [{ type: "bears", parts: FEET, least: 1, on: ["car"], during: midway("seated", "swung") } as const]
            : touch(FEET, false, midway("seated", "swung"), "car")),
          ...touch(FEET, true, actingDuring("swung", "end"), "car"),
          { type: "travel", point: HIPS, along: { x: -way, y: 0, z: 0 }, from: actingEvent("start"), to: actingEvent("seated"), minimum: 0.2 },
          { type: "end", base: "seated" },
        ], { performer: { subject: "a", body, at: { x: way * 0.75, y: 0, z: -0.2 }, yaw: way * 90 }, props: [car] }), [], `${body}, ${drive}, ${first}`);
      }
});

test("brace steps away from where the force comes from, sinks and lifts both palms, for each kind of force", () => {
  const phases = [{ name: "set", length: 0.7 }, { name: "braced", length: 0.6 }];
  for (const body of BODIES)
    for (const [kind, name, x, z] of [["push", "left", 1, 0], ["impact", "right", -1, 0], ["catchBody", "left-ahead", 0.7, 0.7], ["push", "behind", 0.3, -1]] as const) {
      const near: AutoMovieHumanSide = x > 0 ? "left" : "right";
      const from = 1 / Math.hypot(x, z);
      assert.deepEqual(carried(`brace-${kind}-${name}`, body, Base.brace<string>({ time: "braced", kind }, { target: { kind: "point", at: { x, y: 1.1, z }, frame: "world" } }), phases, [
        rests(soleOf(near), "start", "end"), rests(soleOf(other(near)), "braced", "end"),
        { type: "travel", point: soleOf(other(near)), along: { x: -x * from, y: 0, z: -z * from }, from: actingEvent("start"), to: actingEvent("braced"), minimum: 1, per: { measures: ["footBreadth"] } },
        { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("braced"), maximum: -0.02 },
        ...SIDES.map((side): IMotionFeaturePromise => ({ type: "past", point: palmOf(side), of: HIPS, along: UP, during: actingAt("braced"), minimum: 0.1 })),
        { type: "end", base: "standing" },
      ]), [], `${body}, ${kind} from ${name}`);
    }
});

test("brace lays both palms on the pads it is given", () => {
  for (const body of BODIES) {
    const height = body === "m-average" ? 1.25 : 1.1;
    const wall = AutoMovieMotionHumanObject.prop({
      id: "wall", location, fixed: true, frame: socialActCase.at(0, 0, 0.75),
      subject: AutoMovieArchetypePlyoBox.create({ location, id: "wall", kind: "wood", height: 1.8, width: 1, depth: 0.3, mass: 80 }),
      points: Object.fromEntries(SIDES.map((side) => [side, { point: { x: side === "left" ? 0.18 : -0.18, y: height, z: -0.15 }, normal: { x: 0, y: 0, z: -1 } }])),
    });
    assert.deepEqual(carried("brace-pads", body, Base.brace<string>(
      { time: "braced", kind: "push", palms: { left: { prop: "wall", site: "left" }, right: { prop: "wall", site: "right" } } },
      { target: { kind: "point", at: { x: 0, y: height, z: 1 }, frame: "world" } },
    ), [{ name: "set", length: 0.9 }, { name: "braced", length: 0.6 }], [
      ...touch(HANDS, true, actingDuring("braced", "end"), "wall"),
      ...SIDES.map((side): IMotionFeaturePromise => ({ type: "meet", a: palmOf(side), b: { type: "site", prop: "wall", site: side }, during: actingAt("braced", "end") })),
    ], { props: [wall] }), [], body);
  }
});

test("lower stoops or squats, braces the free hand on its thigh and refuses a point out of reach", () => {
  const phases = [{ name: "down", length: 1.2 }, { name: "deepest", length: 1.2 }];
  const lower = (hand: AutoMovieHumanSide, strategy: "stoop" | "squat", z: number) => Base.lower<string>({
    hand, strategy, brace: other(hand), goal: socialActCase.world(hand === "left" ? 0.12 : -0.12, 0.35, z), times: { start: "start", deepest: "deepest", end: "end" },
  });
  for (const body of BODIES) {
    for (const [hand, strategy] of [["left", "stoop"], ["right", "squat"]] as const) {
      const free = other(hand);
      assert.deepEqual(carried(`lower-${strategy}`, body, lower(hand, strategy, 0.3), phases, [
        { type: "meet", a: { type: "socket", socket: hand === "left" ? "palmLeft" : "palmRight" }, b: { type: "world", point: { x: hand === "left" ? 0.12 : -0.12, y: 0.35, z: 0.3 } }, during: actingAt("deepest") },
        // The knees tell a stoop from a squat.
        ...SIDES.map((side): IMotionFeaturePromise => ({ type: "bend", bone: `${side}LowerLeg`, axis: "flexion", during: actingAt("deepest"), ...(strategy === "stoop" ? { maximum: 35 } : { minimum: 75 }) })),
        { type: "apart", a: palmOf(free), b: { type: "joint", bone: `${free}LowerLeg` }, during: actingAt("deepest"), maximum: 0.8, per: { measures: ["thigh"] } },
        rests(HIPS, "start", "end"), { type: "end", base: "standing" },
      ]), [], `${body}, ${strategy}`);
    }
    assert.ok(refused("lower-far", body, lower("right", "squat", 1.6), phases), body);
  }
});

test("dip and footwork refuse what the legs cannot do", () => {
  const dip = [{ name: "down", length: 0.8 }, { name: "deepest", length: 0.8 }];
  const step = [{ name: "ready", length: 0.4 }, { name: "leave", length: 0.8 }, { name: "land", length: 0.4 }];
  for (const body of BODIES) {
    for (const depth of [0.06, 0.2])
      assert.deepEqual(carried(`dip-${depth * 100}`, body, Base.dip<string>({ times: { start: "start", deepest: "deepest", end: "end" }, depth }), dip,
        [goes(HIPS, UP, "start", "deepest", -depth), rests(HIPS, "start", "end")]), [], `${body}, ${depth} m`);
    assert.ok(refused("dip-deep", body, Base.dip<string>({ times: { start: "start", deepest: "deepest", end: "end" }, depth: 1.5 }), dip), body);
    assert.ok(refused("step-far", body, Base.footwork<string>({
      start: "start", end: "end", lift: 0.05, steps: [{ side: "left", leave: "leave", time: "land", target: socialActCase.world(0.1, 0, 1.5) }],
    }), step), body);
  }
});

test("footwork lifts each foot as high as it is told and lands both where they are sent", () => {
  for (const body of BODIES)
    for (const lift of [0.04, 0.1])
      assert.deepEqual(carried(`two-steps-${lift * 100}`, body, Base.footwork<string>({
        start: "start", end: "end", lift,
        steps: [
          { side: "left", leave: "leave", time: "land", target: socialActCase.world(0.2, 0, 0.15) },
          { side: "right", leave: "again", time: "landed", target: socialActCase.world(-0.02, 0, 0.15) },
        ],
      }), [
        { name: "ready", length: 0.4 }, { name: "leave", length: 0.5 }, { name: "land", length: 0.4 }, { name: "again", length: 0.5 }, { name: "landed", length: 0.4 },
      ], [
        ...([["left", "leave", "land", 0.2], ["right", "again", "landed", -0.02]] as const).flatMap(([side, leave, land, x]): IMotionFeaturePromise[] => [
          { type: "height", bones: [`${side}Foot`], during: midway(leave, land), minimum: lift - SITE, maximum: lift + 0.03 },
          { type: "meet", on: "floor", a: soleOf(side), b: { type: "world", point: { x, y: 0, z: 0.15 } }, during: actingAt(land, "end") },
          ...touch([`${other(side)}Foot`], true, actingDuring(leave, land)),
        ]),
        { type: "travel", point: HIPS, along: LEFT, from: actingEvent("start"), to: actingEvent("end"), minimum: 0.03 },
        { type: "end", base: "standing" },
      ]), [], `${body}, ${lift} m`);
});

test("fly takes a route with a bend, lands when it is told and refuses a route of one point", () => {
  const phases = [{ name: "flight", length: 3 }];
  const fly = (route: readonly IAutoMovieVector3[], land: boolean) => Base.fly<string>({ route, land, start: "start", end: "end" });
  for (const body of BODIES) {
    assert.deepEqual(carried("fly-bend", body, fly([{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 1.5 }, { x: 1.5, y: 1, z: 1.5 }], false), phases, [
      { type: "meet", once: true, a: ROOT, b: { type: "world", point: { x: 0, y: 1, z: 1.5 } }, during: actingDuring("start", "end"), within: 0.1 },
      goes(ROOT, LEFT, "start", "end", 1.5), goes(ROOT, UP, "start", "end", 1), { type: "end", base: "airborne" },
    ]), [], body);
    assert.deepEqual(carried("fly-land", body, fly([{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 1 }, { x: 0, y: 0, z: 2 }], true), phases, [
      ...touch(FEET, false, midway("start", "end")), ...touch(FEET, true, actingAt("end")), goes(ROOT, AHEAD, "start", "end", 2), { type: "end", base: "standing" },
    ]), [], body);
    assert.ok(refused("fly-nowhere", body, fly([{ x: 0, y: 0, z: 0 }], false), phases), body);
  }
});

/** The bar that each body reaches with straight arms, and holds on it. */
const bar = (body: Body): IAutoMovieMotionPerformance.IProp => barFeatures.pullUpBar({
  location, kind: "gym", height: body === "m-average" ? 2.07 : 1.75, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5,
});
const BAR: IMotionFeaturePoint = { type: "site", prop: "apparatus", site: "bar" };
const holdOf = (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold => ({
  effector: { type: "hand", side }, kind: "grip",
  target: { type: "offset", axes: "world", of: { type: "site", entity: "apparatus", site: "bar" }, transform: socialActCase.at(side === "left" ? 0.25 : -0.25, 0, 0) },
});
const HOLDS = SIDES.map(holdOf);
const TAKING = [{ name: "take", length: 1.2 }, { name: "hanging", length: 1 }];
const HANG = humanBasePlay(Base.hang<string>({ stances: [{ time: "hanging", holds: HOLDS }] }), TAKING);

test("hang lets one hand go and hangs on by the other", () => {
  for (const body of BODIES)
    for (const side of SIDES) {
      const free = other(side);
      assert.deepEqual(carried(`one-hand-${side}`, body, Base.hang<string>({
        stances: [{ time: "hanging", holds: HOLDS }, { time: "one", holds: [holdOf(side)], free: [{ type: "hand", side: free }] }],
      }), [...TAKING, { name: "one", length: 1.5 }], [
        ...touch(HANDS, true, actingAt("hanging"), "apparatus"),
        ...touch([`${side}Hand`], true, actingDuring("one", "end"), "apparatus"), ...touch([`${free}Hand`, ...FEET], false, actingAt("one", "end")),
        // The mass comes to rest under the hand that stays.
        { type: "apart", on: "floor", a: MASS, b: palmOf(side), during: actingAt("end"), maximum: 0.05 },
        { type: "end", base: "hanging" },
      ], { props: [bar(body)] }), [], `${body}, ${side}`);
    }
});

test("prepareSwing swings out and back on its own clock, and a draw forward starts ahead", () => {
  for (const body of BODIES) {
    const { clock, operation } = Base.prepareSwing({ holds: HOLDS, amplitude: 15 });
    const out = (degrees: number) => ({ minimum: Math.sin((degrees - 2) * Math.PI / 180), maximum: Math.sin((degrees + 2) * Math.PI / 180) });
    const drawn = Base.swing<string>({ holds: HOLDS, amplitude: 45, draw: "forward", start: "there", end: "end" });
    const half = Base.measureSwing(drawn);
    const stage = { props: [bar(body)], before: [HANG] };
    const first: IMotionFeatureCase.IAt = { type: "at", instants: [share("start", "back", 0.5)] };
    assert.deepEqual(carried("swing-clock", body, operation, clock.phases, [
      ...touch(HANDS, true, actingDuring("start", "end"), "apparatus"),
      // Both ways last as long, and the body hangs straight in the middle of each.
      ...[first, midway("back", "end")].map((during): IMotionFeaturePromise => ({ type: "past", as: "share", point: MASS, of: BAR, along: UP, during, maximum: -0.99 })),
      { type: "travel", point: MASS, from: actingEvent("start"), to: actingEvent("end"), maximum: 0.05 },
    ], stage), [], `${body}, on its clock`);
    assert.deepEqual(carried("swing-forward", body, drawn, [
      { name: "draw", length: 1.2 }, { name: "there", length: half, fixed: true }, { name: "back", length: half, fixed: true },
    ], ([["there", AHEAD], ["back", BEHIND], ["end", AHEAD]] as const).map(([event, along]): IMotionFeaturePromise => (
      { type: "past", as: "share", point: MASS, of: BAR, along, during: actingAt(event), ...out(45) }
    )), stage), [], `${body}, from ahead`);
    // A period between two later bottoms is as long as the first half one, twice.
    const whole = Base.swing<string>({ holds: HOLDS, amplitude: 15, start: "start", end: "end" });
    assert.deepEqual(carried("swing-period", body, whole, [
      { name: "period", length: Base.measureSwing(whole, { start: "bottom1", end: "bottom3" }), fixed: true }, { name: "again", length: Base.measureSwing(whole), fixed: true },
      { name: "last", length: Base.measureSwing(whole), fixed: true },
    ], [{ type: "travel", point: MASS, from: actingEvent("start"), to: actingEvent("again"), maximum: 0.05 }], stage), [], `${body}, a period`);
  }
});

test("prepareRopeTraverse hooks the feet over the line in the monkey hang", () => {
  for (const body of BODIES) {
    const { clock, operation } = Base.prepareRopeTraverse({ kind: "traverse", rope: "apparatus", line: "bar", along: 0.3, style: "monkey", manner: { pace: 1.5 } });
    assert.deepEqual(clock.manner, { pace: 1.5 });
    assert.deepEqual(carried("monkey", body, operation, clock.phases, [
      { type: "travel", point: MASS, along: LEFT, from: actingEvent("start"), to: actingEvent("end"), minimum: 0.25, maximum: 0.35 },
      { type: "bears", parts: FEET, least: 1, on: ["apparatus"], during: actingAt("end") },
      { type: "bears", parts: HANDS, least: 1, on: ["apparatus"], during: actingDuring("start", "end") },
    ], { props: [bar(body)], before: [HANG] }), [], body);
  }
});

const LADDER = { count: 10, spacing: 0.305 } as const;
const ladder = (): IAutoMovieMotionPerformance.IProp => socialActCase.fixture("ladder", AutoMovieArchetypeLadder.create({
  location, id: "ladder", kind: "fixed", rungs: LADDER.count, spacing: LADDER.spacing, width: 0.41, rungDiameter: 0.03, mass: 1.5,
}, 1), socialActCase.at(0, 0, 0));

test("climb goes up as many rungs as it is told, by the hand it is told first, on the rungs or the rails", () => {
  const climb = (rungs: number, lead: AutoMovieHumanSide, grips: "rungs" | "rails") => Base.climb<string>({
    route: { type: "ladder", ladder: "ladder", holds: { prefix: "rung", rails: ["leftRail", "rightRail"] }, facing: 35, rungs, lead, grips }, start: "start", end: "end",
  });
  const rung = (n: number): IMotionFeaturePoint => ({ type: "site", prop: "ladder", site: `rung${n}` });
  const stage = (body: Body) => ({ performer: { subject: "a", body, at: { x: 0, y: 0, z: 0.35 }, yaw: 180 }, props: [ladder()] });
  for (const body of BODIES) {
    for (const [rungs, lead, grips] of [[2, "left", "rungs"], [3, "right", "rails"]] as const)
      assert.deepEqual(carried(`climb-${rungs}`, body, climb(rungs, lead, grips), [{ name: "climbing", length: 4 * rungs }], [
        actingOrder("handsOn", `${lead}HandContact1`, `${other(lead)}HandContact1`),
        ...touch(HANDS, true, actingAt("handsOn", "end"), "ladder"),
        { type: "bears", parts: [...HANDS, ...FEET], least: 3, during: actingDuring("handsOn", "end") },
        goes(HIPS, UP, `${lead}FootContact1`, "end", (rungs - 1) * LADDER.spacing, 0.08),
        // Each ankle ends over the last rung and under the next.
        ...FEET.flatMap((bone): IMotionFeaturePromise[] => [
          { type: "past", point: { type: "joint", bone }, of: rung(rungs), along: UP, during: actingAt("end"), minimum: 0 },
          { type: "past", point: rung(rungs + 1), of: { type: "joint", bone }, along: UP, during: actingAt("end"), minimum: 0 },
        ]),
        ...SIDES.map((side): IMotionFeaturePromise => ({
          type: "past", point: palmOf(side), of: rung(1), along: { x: side === "left" ? -1 : 1, y: 0, z: 0 }, during: actingAt("end"),
          // A rail stands at the end of the rungs.
          ...(grips === "rails" ? { minimum: 0.15 } : { maximum: 0.18 }),
        })),
      ], stage(body)), [], `${body}, ${rungs} by the ${grips}`);
    for (const rungs of [0, LADDER.count + 2])
      assert.ok(refused(`climb-${rungs}`, body, climb(rungs, "left", "rungs"), [{ name: "climbing", length: 12 }], stage(body)), `${body}, ${rungs}`);
  }
});

test("measureClimb places a phase on an event of the climb", () => {
  for (const body of BODIES) {
    const { operation } = Base.prepareRopeTraverse({ kind: "traverse", rope: "apparatus", line: "bar", along: 0.3, style: "hang" });
    assert.deepEqual(carried("climb-parts", body, operation, [
      { name: "first", length: Base.measureClimb(operation, { end: "move2" }), fixed: true }, { name: "rest", length: Base.measureClimb(operation, { start: "move2" }), fixed: true },
    ], [
      { type: "last", from: actingEvent("rest"), to: actingEvent("move2"), minimum: -1e-6, maximum: 1e-6 },
      { type: "last", from: actingEvent("start"), to: actingEvent("rest"), minimum: 0.2 },
      { type: "travel", point: MASS, along: LEFT, from: actingEvent("start"), to: actingEvent("end"), minimum: 0.25, maximum: 0.35 },
    ], { props: [bar(body)], before: [HANG] }), [], body);
  }
});

test("coast turns about its own axis on the way and stops at the bar it catches", () => {
  const feet = SIDES.map((side): IAutoMovieMotionHumanBase.IHold => ({
    effector: { type: "foot", side }, kind: "bear", target: { type: "surface", under: { x: side === "left" ? 0.1 : -0.1, y: 0, z: 0 } },
  }));
  for (const body of BODIES) {
    for (const turns of [0.25, -0.25])
      assert.deepEqual(carried(`spin-${turns > 0 ? "left" : "right"}`, body, Base.coast<string>({
        push: { holds: feet, start: "push", end: "drift", velocity: { x: 0, y: 0.5, z: 0 } }, spin: { x: 0, y: turns, z: 0 },
      }), [{ name: "push", length: 0.5 }, { name: "drift", length: 2 }], [
        goes(MASS, UP, "drift", "end", 1),
        // A quarter to the left takes the left shoulder from +X to behind.
        {
          type: "past", as: "share", point: { type: "joint", bone: "leftUpperArm" }, of: { type: "joint", bone: "rightUpperArm" },
          along: turns > 0 ? BEHIND : AHEAD, during: actingAt("end"), minimum: 0.98,
        },
      ]), [], `${body}, ${turns}`);
    // Without a stated speed the push is the one that meets the catch.
    assert.deepEqual(carried("caught", body, Base.coast<string>({
      push: { holds: feet, start: "push", end: "drift" }, catch: { holds: HOLDS, start: "reach", end: "held" },
    }), [{ name: "push", length: 0.5 }, { name: "drift", length: 1.5 }, { name: "reach", length: 0.6 }, { name: "held", length: 0.8 }], [
      ...touch([...HANDS, ...FEET], false, midway("drift", "reach")), ...touch(HANDS, true, actingDuring("held", "end"), "apparatus"),
      rests(MASS, "held", "end"),
    ], { props: [bar(body)] }), [], `${body}, caught`);
  }
});

test("ride stands on a deck that speeds up, upright or leaning into it by the share it is told", () => {
  const acceleration = 1;
  for (const body of BODIES)
    for (const lean of [0, 1])
      assert.deepEqual(carried(`ride-${lean}`, body, Base.ride<string>({ site: socialActCase.siteOf("deck", "deck"), posture: "stand", share: lean }), [
        { name: "riding", length: 2.5 },
      ], [
        ...SIDES.map((side): IMotionFeaturePromise => ({ type: "stays", point: soleOf(side), on: sailingDeck.POINT, during: actingDuring("start", "end"), within: SITE })),
        goes(ROOT, AHEAD, "start", "end", acceleration * 2.5 ** 2 / 2, 0.15),
        // Gravity and the deck's push add up to a line six degrees off the upright.
        {
          type: "past", as: "share", point: MASS, of: sailingDeck.POINT, along: AHEAD, during: midway("start", "end"),
          minimum: lean * acceleration / GRAVITY - 0.045, maximum: lean * acceleration / GRAVITY + 0.045,
        },
        { type: "end", base: "standing" },
      ], {
        placement: {
          ...sailingDeck(location, 0, { metres: 4.5, acceleration, cruise: 3, endSpeed: 3 }), site: "deck",
          place: ({ y }) => ({ performers: [{ subject: "a", body, at: { x: 0, y, z: 0 } }] }),
        },
      }), [], `${body}, share ${lean}`);
});

test("glide keeps each sole on its stance of a board that rolls, with the knees as bent as it is told", () => {
  const board = () => AutoMovieArchetypeSkateboard.create({
    location, id: "board", model: "specimen", width: 0.24, length: 0.76, wheelbase: 0.36, mass: 2.6, tread: 0.04, baseplate: 0.07, thickness: 0.013,
    truck: 0.065, wheel: 0.058, nose: 0.15, tail: 0.14, kick: 25, corner: 0.09, pop: 0.04, lean: 20, pivot: 40,
  });
  for (const body of BODIES)
    for (const crouch of [15, 50])
      assert.deepEqual(carried(`glide-${crouch}`, body, Base.glide<string>({
        on: { type: "deck", feet: { left: socialActCase.siteOf("board", "frontStance"), right: socialActCase.siteOf("board", "rearStance") } }, crouch,
      }), [{ name: "rolling", length: 2 }], [
        ...([["left", "frontStance"], ["right", "rearStance"]] as const).map(([side, site]): IMotionFeaturePromise => (
          { type: "meet", a: soleOf(side), b: { type: "site", prop: "board", site }, during: actingDuring("start", "end") }
        )),
        ...SIDES.map((side): IMotionFeaturePromise => ({ type: "bend", bone: `${side}LowerLeg`, axis: "flexion", during: actingAt("end"), minimum: crouch - 8, maximum: crouch + 8 })),
        { type: "travel", point: MASS, along: BEHIND, from: actingEvent("start"), to: actingEvent("end"), minimum: 1.9, maximum: 2.1 },
      ], {
        // The nose looks toward -Z and the rider stands across the board, their left foot toward it.
        placement: {
          ...onRails(board(), location, socialActCase.at(0, 0, 0), { type: "translation", frame: socialActCase.at(0, 0, 0), velocity: { x: 0, y: 0, z: -1 } }),
          site: "frontStance", place: ({ y }) => ({ performers: [{ subject: "a", body, at: { x: 0, y, z: 0 }, yaw: 90 }] }),
        },
      }), [], `${body}, ${crouch} degrees`);
});

test("slide on the seat or the back goes as far as its friction lets it", () => {
  const down = (posture: "sitLong" | "supine") => humanBasePlay(Base.lieDown<string>({
    start: "start", route: [{ posture: "sit", time: "seat" }, { posture, time: "there" }],
  }), [{ name: "down", length: 1.4 }, { name: "seat", length: 1.4 }, { name: "there", length: 0.4 }]);
  for (const body of BODIES)
    for (const [part, posture, friction, contact] of [["seat", "sitLong", 0.3, "seat"], ["back", "supine", 0.15, "back"]] as const) {
      const speed = 1.5;
      const stop = speed / (friction * GRAVITY);
      assert.deepEqual(carried(`slide-${part}`, body, Base.slide<string>({ part, friction, velocity: { x: 0, y: 0, z: speed }, start: "start", end: "end" }), [
        { name: "sliding", length: stop, fixed: true }, { name: "stopped", length: 0.5 },
      ], [
        goes(HIPS, AHEAD, "start", "stopped", speed * stop / 2), rests(HIPS, "stopped", "end"),
        { type: "contact", part: contact, open: true, during: actingDuring("start", "end") },
      ], { before: [down(posture)] }), [], `${body}, ${part}`);
    }
});

test("settle follows a frame that moves and passes the places on its way", () => {
  for (const body of BODIES)
    assert.deepEqual(carried("settle-deck", body, Base.settle<string>({
      frame: socialActCase.siteOf("deck", "deck"),
      via: [{ type: "offset", of: socialActCase.siteOf("deck", "deck"), transform: socialActCase.at(0.3, 0, 0) }],
      posture: { root: { x: 0, y: 0, z: 0.4 }, yaw: 0, pitch: 0, roll: 0, joints: { leftLowerArm: [40, 0, 0] }, limbs: {} },
      start: "start", end: "settled",
    }), [{ name: "settling", length: 2 }, { name: "settled", length: 1 }], [
      { type: "meet", once: true, a: ROOT, b: { type: "world", point: { x: 0.3, y: 0, z: 0 } }, on: "floor", during: actingDuring("start", "settled"), within: 0.6 },
      { type: "past", point: ROOT, of: sailingDeck.POINT, along: LEFT, during: midway("start", "settled"), minimum: 0.1 },
      { type: "past", point: ROOT, of: sailingDeck.POINT, along: AHEAD, during: actingDuring("settled", "end"), minimum: 0.4 - SITE, maximum: 0.4 + SITE },
      { type: "bend", bone: "leftLowerArm", axis: "flexion", during: actingAt("settled", "end"), minimum: 39, maximum: 41 },
    ], {
      placement: {
        ...sailingDeck(location, 0, { metres: 0.6, startSpeed: 0.2, acceleration: 1, cruise: 0.2, endSpeed: 0.2 }), site: "deck",
        place: ({ y }) => ({ performers: [{ subject: "a", body, at: { x: 0, y, z: 0 } }] }),
      },
    }), [], body);
});

test("nestle meets other regions and refuses a partner across the room", () => {
  const down = humanBasePlay(Base.lieDown<string>({ start: "start", route: [{ posture: "sit", time: "seat" }, { posture: "supine", time: "there" }] }), [
    { name: "down", length: 1.4 }, { name: "seat", length: 1.4 }, { name: "there", length: 0.4 },
  ]);
  const resting = humanBasePlay(Base.support<string>({ contacts: [{ effector: { type: "back" } }], ends: "lying" }), [{ name: "resting", length: 2 }]);
  const phases = [{ name: "sliding", length: 1.5 }, { name: "there", length: 0.5 }];
  const nestle = Base.nestle<string>({ partner: "b", region: "hipLeft", partnerRegion: "hipRight", gap: 0.02, start: "start", end: "there" });
  const beside = (x: number): humanBaseFilm.IStage => ({ before: [down], others: [{ performer: { subject: "b", body: "m-average", at: { x, y: 0, z: 0 } }, plays: [down, resting] }] });
  for (const body of BODIES) {
    assert.deepEqual(carried("nestle-hips", body, nestle, phases, [{
      type: "apart", a: { type: "region", subject: "a", region: "hipLeft" }, b: { type: "region", subject: "b", region: "hipRight" },
      during: actingDuring("there", "end"), minimum: 0.02 - SITE, maximum: 0.02 + SITE,
    }], beside(0.7)), [], body);
    assert.ok(refused("nestle-far", body, nestle, phases, beside(6)), body);
  }
});

test("a swim has one phase for each cycle, floats at its water and strokes the way it is named", () => {
  for (const body of BODIES) {
    for (const [stroke, cycles, water, palm] of [["frontCrawl", 1, 1.2, "palmLeft"], ["frontCrawl", 3, 1.6, "palmLeft"], ["backstroke", 2, 1.2, "palmRight"], ["breaststroke", 2, 1.4, "palmLeft"], ["dogPaddle", 2, 1.2, "palmLeft"]] as const) {
      const swim = Base.swim<string>({ stroke, cycles, water, start: "start", end: "end" });
      assert.deepEqual(carried(`swim-${stroke}-${cycles}`, body, swim, strokes(swim, cycles), [
        // Every cycle takes the hand out along the body once and back.
        { type: "swings", point: { type: "region", region: palm }, along: AHEAD, count: cycles, least: 0.2, during: actingDuring("start", "end") },
        { type: "past", point: HIPS, of: { type: "world", point: { x: 0, y: water, z: 0 } }, along: UP, during: actingAt("start", "end"), minimum: -0.6, maximum: 0.05 },
        { type: "end", base: "immersed" },
      ]), [], `${body}, ${stroke}`);
    }
    const path = [{ x: 0, y: 1.2, z: 0 }, { x: 0, y: 1.2, z: 6 }];
    const along = Base.swim<string>({ stroke: "frontCrawl", path, water: 1.2, start: "start", end: "end" });
    assert.deepEqual(carried("swim-path", body, along, [{ name: "swimming", length: Base.measureSwim(along), fixed: true }], [
      goes(ROOT, AHEAD, "start", "end", 6, 0.05), { type: "end", base: "immersed" },
    ]), [], `${body}, along a path`);
  }
});

test("measureSwim gives an authored rhythm its period and refuses one that treads without", () => {
  const kick = (period: number) => ({
    period,
    joints: SIDES.map((side, i) => ({
      bone: `${side}LowerLeg`, flexion: { mean: 60, waves: [{ beats: 1, phase: i / 2, amplitude: 25 }] },
    } as const)),
  });
  for (const body of BODIES) {
    for (const [period, cycles] of [[0.9, 2], [1.4, 1]] as const) {
      const swim = Base.swim<string>({ stroke: "treadWater", cycles, water: 1.4, rhythm: kick(period), start: "start", end: "end" });
      const film = filmed(`tread-${cycles}`, body, swim, strokes(swim, cycles));
      assert.ok(Math.abs(lengthOf(film) - period * cycles) < 1e-6, `${body}: ${lengthOf(film)} s`);
    }
    const bare = Base.swim<string>({ stroke: "treadWater", cycles: 1, water: 1.4, start: "start", end: "end" });
    assert.ok(refused("tread-bare", body, bare, strokes(bare, 1)), body);
    // Trained swimmers keep 39 to 41 cycles a minute over 400 m (PMC6942486), and sprint faster.
    const crawl = Base.swim<string>({ stroke: "frontCrawl", cycles: 1, water: 1.2, start: "start", end: "end" });
    const seconds = lengthOf(filmed("crawl-cycle", body, crawl, strokes(crawl, 1)));
    assert.ok(seconds > 60 / 60 && seconds < 60 / 35, `${body}: ${seconds} s`);
  }
});

/** One phase per cycle, each as long as the cycle of the swim. */
function strokes(swim: ReturnType<typeof Base.swim<string>>, cycles: number): humanBaseFilm.Phases {
  return Array.from({ length: cycles }, (_, i) => ({
    name: `cycle${i + 1}`, fixed: true,
    length: Base.measureSwim(swim, { ...(i === 0 ? {} : { start: `stroke${i + 1}` }), ...(i + 1 === cycles ? {} : { end: `stroke${i + 2}` }) }),
  }));
}

test("measureRise and measureScoot end a phase at an event and refuse one that is not there", () => {
  const rise = Base.standUp<string>({ times: { seatOff: "seatOff", standing: "standing" } });
  const shift = (by: number) => Base.scoot<string>({ times: { seatOff: "seatOff", seatContact: "seatContact" }, by, side: "left" });
  const stage = { fitted: chairs, before: [SAT] };
  for (const body of BODIES) {
    const parts = filmed("rise-parts", body, rise, [
      { name: "lean", length: Base.measureRise(rise, { end: "seatOff" }), fixed: true },
      { name: "seatOff", length: Base.measureRise(rise, { start: "seatOff", end: "standing" }), fixed: true },
      { name: "standing", length: 0.3, fixed: true },
    ], stage);
    // The seat bears no longer from the instant that the measure ends at.
    const off = parts.contacts.filter(({ part, action }) => part === "seat" && action === "act").map(({ end }) => end);
    assert.ok(off.length === 1 && Math.abs(off[0]! - secondOf(parts, "seatOff")) < 1e-6, `${body}: ${off}`);
    assert.ok(refused("rise-nowhere", body, rise, [{ name: "lean", length: Base.measureRise(rise, { end: "nowhere" }), fixed: true }, { name: "seatOff", length: 1 }, { name: "standing", length: 0.3 }], stage), body);
    const seconds = [0.03, 0.07].map((by) => {
      const operation = shift(by);
      return lengthOf(filmed(`scoot-${by * 100}`, body, operation, [
        { name: "lean", length: Base.measureScoot(operation, { end: "seatOff" }), fixed: true },
        { name: "seatOff", length: Base.measureScoot(operation, { start: "seatOff", end: "seatContact" }), fixed: true },
        { name: "seatContact", length: 0.3, fixed: true },
      ], stage));
    });
    // A longer way along the seat is never the shorter one in time.
    assert.ok(seconds[1]! >= seconds[0]!, `${body}: ${seconds}`);
  }
});

test("travel passes the places it is told, first by the foot it is told, in steps of the stated length and time", () => {
  for (const body of BODIES)
    for (const lead of SIDES) {
      const steps = { lead, length: 0.5, period: 0.6, swing: 0.4, lift: 0.05 };
      const walk = (z: number, via?: number) => Base.travel<string>({
        target: socialActCase.world(0, 0, z), steps, start: "start", end: "end", ...(via === undefined ? {} : { via: [socialActCase.world(via, 0, z / 2)] }),
      });
      const played = (z: number) => filmed(`walk-${lead}-${z}`, body, walk(z), [{ name: "walk", length: Base.route(walk(z)), fixed: true }]);
      const [near, far] = [played(1.5), played(3)];
      const falls = near.footfalls.filter(({ performer }) => performer === "a");
      assert.equal(falls[0]?.foot, lead === "left" ? "leftFoot" : "rightFoot", body);
      // No step is longer than told, so 1.5 m more are three more of them, and three periods.
      const longest = falls.slice(1).map((fall, i) => Math.abs(fall.point.z - falls[i]!.point.z)).reduce((a, b) => Math.max(a, b), 0);
      assert.ok(longest <= 0.5 + SITE, `${body}: ${longest} m`);
      assert.equal(far.footfalls.length - near.footfalls.length, 3, body);
      assert.ok(Math.abs(lengthOf(far) - lengthOf(near) - 3 * steps.period) < 0.02, `${body}: ${lengthOf(near)} and ${lengthOf(far)} s`);
      assert.deepEqual(carried(`via-${lead}`, body, walk(3, lead === "left" ? 0.5 : -0.5), [{ name: "walk", length: Base.route(walk(3, lead === "left" ? 0.5 : -0.5)), fixed: true }], [
        { type: "meet", once: true, on: "floor", a: ROOT, b: { type: "world", point: { x: lead === "left" ? 0.5 : -0.5, y: 0, z: 1.5 } }, during: actingDuring("start", "end"), within: 0.1 },
        { type: "meet", on: "floor", a: ROOT, b: { type: "world", point: { x: 0, y: 0, z: 3 } }, during: actingAt("end"), within: 0.05 },
        { type: "end", base: "standing" },
      ]), [], `${body}, past a place on the ${lead}`);
    }
});

test("route times a part of a walk up to its last footfall", () => {
  const walk = Base.travel<string>({ target: socialActCase.world(0, 0, 2), start: "start", end: "end" });
  for (const body of BODIES) {
    const film = filmed("route-parts", body, walk, [
      { name: "walk", length: Base.route(walk, { end: "lastFootfall" }), fixed: true }, { name: "closing", length: Base.route(walk, { start: "lastFootfall" }), fixed: true },
    ]);
    const last = Math.max(...film.footfalls.map(({ filmSecond }) => filmSecond));
    assert.ok(Math.abs(secondOf(film, "closing") - last) < 1e-6, `${body}: ${secondOf(film, "closing")} and ${last} s`);
    const whole = filmed("route-whole", body, walk, [{ name: "walk", length: Base.route(walk), fixed: true }]);
    assert.ok(Math.abs(lengthOf(whole) - lengthOf(film)) < 1e-6, body);
  }
});

test("ropeTranslation carries what it leads at its velocity from its frame", () => {
  const waiting = Base.stand<string>();
  for (const [name, velocity] of [["ahead", { x: 0, y: 0, z: 0.4 }], ["aside", { x: -0.2, y: 0, z: 0.1 }]] as const) {
    const frame = socialActCase.at(2, 0, 1);
    const { course } = Base.ropeTranslation({ frame, velocity });
    const { subject } = bar("m-average");
    assert.ok(subject !== undefined && subject.type === "model");
    const at = (axis: "x" | "z"): IMotionFeaturePromise => goes(BAR, axis === "x" ? LEFT : AHEAD, "start", "end", 2 * velocity[axis], 1e-4);
    assert.deepEqual(carried(`rope-${name}`, "m-average", waiting, [{ name: "waiting", length: 2, fixed: true }], [
      at("x"), at("z"),
      { type: "past", point: BAR, of: { type: "world", point: frame.position }, along: LEFT, during: actingAt("start"), minimum: -1e-3, maximum: 1e-3 },
    ], {
      placement: {
        ...onRails(subject, location, frame, course), site: "bar", place: () => ({ performers: [{ subject: "a", body: "m-average" }] }),
      },
    }), [], name);
  }
});
