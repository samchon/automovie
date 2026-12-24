import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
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
import { stageBedside } from "../../../../executable/cases/internal/stageBedside";
import { AutoMovieMotionHumanBase as Base, AutoMovieMotionHumanChain as Chain } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { humanBasePlay } from "../../../../internal/test/motions/humanBasePlay";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const session = motionSession.file();
const location = here();

const BODIES = ["m-average", "f-small"] as const;
type Body = (typeof BODIES)[number];
type Phases = readonly IAutoMovieMotionHumanPhases.IPhase<string>[];

const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const GRAVITY: number = 9.80665;
const UP = { x: 0, y: 1, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;
const BEHIND = { x: 0, y: 0, z: -1 } as const;
const HIPS: IMotionFeaturePoint = { type: "joint", bone: "hips" };
const NECK: IMotionFeaturePoint = { type: "joint", bone: "neck" };
const ROOT: IMotionFeaturePoint = { type: "root" };
const MASS: IMotionFeaturePoint = { type: "mass" };
const HANDS = ["leftHand", "rightHand"] as const;
const FEET = ["leftFoot", "rightFoot"] as const;

/** The middle of a stretch of the action. */
const midway = (from: string, to: string): IMotionFeatureCase.IAt =>
  ({ type: "at", instants: [{ type: "share", from: actingEvent(from), to: actingEvent(to), share: 0.5 }] });

/** Play one operation as what carries the body, after the plays before it, and list every broken promise. */
function carried(
  name: string,
  body: Body,
  operation: IAutoMovieMotionHumanOperand<string>,
  phases: Phases,
  promises: readonly IMotionFeaturePromise[],
  stage: {
    before?: readonly IAutoMovieMotionHumanPlay[];
    performer?: IMotionFeatureCase.IPerformer;
    props?: readonly IAutoMovieMotionPerformance.IProp[];
    fitted?: (measure: IAutoMovieBodyMeasure) => readonly IAutoMovieMotionPerformance.IProp[];
  } = {},
): string[] {
  const { before = [], fitted, performer, props } = stage;
  return playHumanOperand.feature({
    name: `base-${name}-${body}`, location, promises,
    performers: [performer ?? { subject: "a", body }],
    ...(props === undefined ? {} : { props }),
    ...(fitted === undefined ? {} : { fitted: (measure: IAutoMovieBodyMeasure) => ({ props: fitted(measure) }) }),
    composition: [...before, humanBasePlay(operation, phases)].reduce(
      (chain, play, i) => chain.play({ ...play, location, id: i === before.length ? "act" : `before${i}` }),
      Chain.subject("a", location),
    ),
  }, session);
}

/** A gym bar that each body reaches with straight arms, and both hands on it half a metre apart. */
const bar = (body: Body): IAutoMovieMotionPerformance.IProp => barFeatures.pullUpBar({
  location, kind: "gym", height: body === "m-average" ? 2.07 : 1.75, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5,
});
const BAR: IMotionFeaturePoint = { type: "site", prop: "apparatus", site: "bar" };
const HOLDS: readonly IAutoMovieMotionHumanBase.IHold[] = (["left", "right"] as const).map((side) => ({
  effector: { type: "hand", side }, kind: "grip",
  target: {
    type: "offset", axes: "world", of: { type: "site", entity: "apparatus", site: "bar" },
    transform: { position: { x: side === "left" ? 0.25 : -0.25, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  },
}));
const gripped = (during: IMotionFeatureCase.Span): IMotionFeaturePromise[] => HANDS.map((part) =>
  ({ type: "contact", part, kind: "grip", with: "apparatus", open: true, during }));

const HANG = humanBasePlay(Base.hang<string>({ stances: [{ time: "hanging", holds: HOLDS }] }), [
  { name: "take", length: 1.2 }, { name: "hanging", length: 1 },
]);

test("hang takes the bar with both hands and leaves the feet free below it", () => {
  for (const body of BODIES)
    assert.deepEqual(carried("hang", body, Base.hang<string>({ stances: [{ time: "hanging", holds: HOLDS }] }), [
      { name: "take", length: 1.2 }, { name: "hanging", length: 1 },
    ], [
      ...gripped(actingDuring("hanging", "end")),
      ...FEET.map((part): IMotionFeaturePromise => ({ type: "contact", part, open: false, during: actingDuring("hanging", "end") })),
      // A body that hangs at rest has its mass under its grips.
      { type: "past", point: MASS, of: BAR, along: UP, during: actingAt("end"), maximum: -0.6 },
      { type: "past", point: MASS, of: BAR, along: AHEAD, during: actingAt("end"), minimum: -0.02, maximum: 0.02 },
      { type: "end", base: "hanging" },
    ], { props: [bar(body)] }), [], body);
});

test("swing goes to the other side and back about its grips, in the time that gravity takes", () => {
  for (const body of BODIES) {
    const swing = Base.swing<string>({ holds: HOLDS, amplitude: 30, draw: "backward", start: "there", end: "end" });
    const half = Base.measureSwing(swing);
    assert.deepEqual(carried("swing", body, swing, [
      { name: "draw", length: 1 }, { name: "there", length: half, fixed: true }, { name: "back", length: half, fixed: true },
    ], [
      ...gripped(actingDuring("start", "end")),
      // Seen from the grips the mass hangs 30 degrees out at each turn, and straight down between them.
      ...([["there", BEHIND], ["back", AHEAD], ["end", BEHIND]] as const).map(([event, along]): IMotionFeaturePromise => ({
        type: "past", as: "share", point: MASS, of: BAR, along, during: actingAt(event), minimum: Math.sin(28 * Math.PI / 180), maximum: Math.sin(32 * Math.PI / 180),
      })),
      { type: "past", as: "share", point: MASS, of: BAR, along: UP, during: midway("there", "back"), maximum: -0.99 },
      // A straight body is a rod of 1.8 to 2.4 m with its hands at the end: half a period is pi * sqrt(2 l / 3 g).
      {
        type: "last", from: actingEvent("there"), to: actingEvent("back"),
        minimum: Math.PI * Math.sqrt(2 * 1.8 / (3 * GRAVITY)), maximum: Math.PI * Math.sqrt(2 * 2.4 / (3 * GRAVITY)) * 1.1,
      },
    ], { props: [bar(body)], before: [HANG] }), [], body);
  }
});

test("prepareSwing times both ways of a swing by the swing itself", () => {
  const { clock, operation } = Base.prepareSwing({ holds: HOLDS, amplitude: 30 });
  assert.deepEqual(clock.phases.map(({ name, length }) => [name, length]),
    [["there", Base.measureSwing(operation)], ["back", Base.measureSwing(operation)]]);
  assert.deepEqual([operation.props.start, operation.props.end, operation.props.amplitude], ["start", "end", 30]);
});

test("prepareRopeTraverse carries a hanging body along the line, one way or the other", () => {
  for (const body of BODIES)
    for (const along of [0.3, -0.3]) {
      const { clock, operation } = Base.prepareRopeTraverse({
        kind: "traverse", rope: "apparatus", line: "bar", along, style: "hang",
      });
      assert.deepEqual(clock.phases[0]!.length, Base.measureClimb(operation));
      const moved = carried(`traverse-${along > 0 ? "on" : "back"}`, body, operation, clock.phases, [
        // The bar runs along the world's X axis, and the mass ends under the hands that have moved.
        { type: "travel", point: MASS, along: { x: Math.sign(along), y: 0, z: 0 }, from: actingEvent("start"), to: actingEvent("end"), minimum: 0.25, maximum: 0.35 },
        { type: "bears", parts: HANDS, least: 1, on: ["apparatus"], during: actingDuring("start", "end") },
        ...FEET.map((part): IMotionFeaturePromise => ({ type: "contact", part, open: false, during: actingAt("start", "end") })),
      ], { props: [bar(body)], before: [HANG] });
      assert.deepEqual(moved, [], `${body}, ${along}`);
    }
});

test("coast drifts in a straight line at the speed of the push, and nothing pulls it down", () => {
  const feet = (["left", "right"] as const).map((side): IAutoMovieMotionHumanBase.IHold => ({
    effector: { type: "foot", side }, kind: "bear",
    target: { type: "surface", under: { x: side === "left" ? 0.1 : -0.1, y: 0, z: 0 } },
  }));
  for (const body of BODIES)
    assert.deepEqual(carried("coast", body, Base.coast<string>({
      push: { holds: feet, start: "push", end: "drift", velocity: { x: 0, y: 0.6, z: 0.3 } },
    }), [{ name: "push", length: 0.5 }, { name: "drift", length: 2 }], [
      { type: "travel", point: MASS, measure: "height", from: actingEvent("drift"), to: actingEvent("end"), minimum: 1.2 - SITE, maximum: 1.2 + SITE },
      { type: "travel", point: MASS, along: AHEAD, from: actingEvent("drift"), to: actingEvent("end"), minimum: 0.6 - SITE, maximum: 0.6 + SITE },
      ...FEET.map((part): IMotionFeaturePromise => ({ type: "contact", part, open: false, during: actingAt("end") })),
    ]), [], body);
});

test("slide stops where friction has used up the speed, at twice the speed four times as far", () => {
  for (const body of BODIES)
    for (const speed of [1, 2]) {
      const friction = 0.2;
      const stop = speed / (friction * GRAVITY);
      assert.deepEqual(carried(`slide-${speed}`, body, Base.slide<string>({
        part: "soles", friction, velocity: { x: 0, y: 0, z: speed }, start: "start", end: "end",
      }), [{ name: "sliding", length: stop }, { name: "stopped", length: 0.5 }], [
        {
          type: "travel", point: ROOT, along: AHEAD, from: actingEvent("start"), to: actingEvent("stopped"),
          minimum: speed * stop / 2 - SITE, maximum: speed * stop / 2 + SITE,
        },
        { type: "travel", point: ROOT, from: actingEvent("stopped"), to: actingEvent("end"), maximum: SITE },
        ...FEET.map((part): IMotionFeaturePromise => ({ type: "contact", part, open: true, during: actingDuring("start", "end") })),
      ]), [], `${body}, ${speed} m/s`);
    }
});

test("settle brings the body into the posture it is given, as seen from its frame", () => {
  for (const body of BODIES)
    for (const bend of [20, 45])
      assert.deepEqual(carried(`settle-${bend}`, body, Base.settle<string>({
        frame: { type: "root" },
        posture: { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: { leftLowerArm: [bend, 0, 0] }, limbs: {} },
        start: "start", end: "settled",
      }), [{ name: "settling", length: 1 }, { name: "settled", length: 0.5 }], [
        { type: "bend", bone: "leftLowerArm", axis: "flexion", during: actingDuring("settled", "end"), minimum: bend - 0.5, maximum: bend + 0.5 },
        { type: "travel", point: ROOT, from: actingEvent("start"), to: actingEvent("end"), maximum: SITE },
      ]), [], `${body}, ${bend} degrees`);
});

test("roll turns the body over its back and brings it to its feet, forward and backward", () => {
  for (const body of BODIES)
    for (const direction of ["forward", "backward"] as const)
      assert.deepEqual(carried(`roll-${direction}`, body, Base.roll<string>({
        direction, start: "start", tucked: "tucked", rolled: "rolled", risen: "risen", tuck: { both: { hip: 120, knee: 120 } },
      }), [
        { name: "down", length: 0.8 }, { name: "tucked", length: 0.8 }, { name: "rolled", length: 0.6 }, { name: "risen", length: 0.4 },
      ], [
        actingOrder("tucked", "rolled", "risen"),
        // Half a turn on, the hips are over the neck.
        { type: "past", point: HIPS, of: NECK, along: UP, during: midway("tucked", "rolled"), minimum: 0.05 },
        {
          type: "travel", point: ROOT, along: direction === "forward" ? AHEAD : BEHIND,
          from: actingEvent("start"), to: actingEvent("end"), minimum: 0.5,
        },
        { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("end"), minimum: -SITE, maximum: SITE },
        { type: "end", base: "standing" },
      ]), [], `${body}, ${direction}`);
});

test("lieOn lies a body down on a bed from its edge and brings it back to that edge", () => {
  for (const body of BODIES) {
    const { bed, performer } = stageBedside({
      model: { location, height: body === "m-average" ? 0.39 : 0.35, mass: 40, thickness: 0.2 }, seed: 1,
      performer: { subject: "a", body },
    });
    const { SITTING } = satDown;
    const seating = Base.prepareSeating({ seat: { carrier: "bed", point: "rightSide" }, ...SITTING });
    const sat = humanBasePlay(seating.operation, seating.clock.phases);
    const onBed = { prop: "bed", edge: "rightSide", start: "start", position: "supine" } as const;
    const phases: Phases = [{ name: "turn", length: 1.5 }, { name: "side", length: 1.5 }, { name: "there", length: 0.5 }];
    const down = Base.lieOn<string>({ ...onBed, times: ["side", "there"] });
    const stage = { performer, props: [bed] };
    assert.deepEqual(carried("lie-on", body, down, phases, [
      { type: "contact", part: "back", with: "bed", open: true, during: actingDuring("there", "end") },
      { type: "past", as: "share", point: NECK, of: HIPS, along: UP, during: actingAt("there"), minimum: -0.2, maximum: 0.2 },
      { type: "end", base: "lying" },
    ], { ...stage, before: [sat] }), [], body);
    assert.deepEqual(carried("rise-from", body, Base.lieOn<string>({ ...onBed, rise: true, times: ["side", "there"] }), phases, [
      { type: "contact", part: "back", with: "bed", open: false, during: actingAt("there", "end") },
      { type: "contact", part: "seat", with: "bed", open: true, during: actingDuring("there", "end") },
      { type: "past", as: "share", point: NECK, of: HIPS, along: UP, during: actingAt("end"), minimum: 0.9 },
      { type: "end", base: "seated" },
    ], { ...stage, before: [sat, humanBasePlay(down, phases)] }), [], body);
  }
});

test("a rise and a shift along the seat take the time that they measure", () => {
  const seating = Base.prepareSeating({ seat: { carrier: "chair", point: "seat" }, ...satDown.SITTING });
  const sat = humanBasePlay(seating.operation, seating.clock.phases);
  const fitted = (measure: IAutoMovieBodyMeasure) => satDown(measure).props;
  const rise = Base.standUp<string>({ times: { seatOff: "seatOff", standing: "standing" } });
  const shift = Base.scoot<string>({ times: { seatOff: "seatOff", seatContact: "seatContact" }, by: 0.05, side: "right" });
  for (const body of BODIES) {
    // Slower than a jump off the seat, and done within the three seconds of a slow riser.
    const lasts: IMotionFeaturePromise = { type: "last", from: actingEvent("start"), to: actingEvent("end"), minimum: 0.5, maximum: 5 };
    assert.deepEqual(carried("measured-rise", body, rise, [
      { name: "lean", length: Base.measureRise(rise, { end: "seatOff" }), fixed: true },
      { name: "seatOff", length: Base.measureRise(rise, { start: "seatOff", end: "standing" }), fixed: true },
      { name: "standing", length: 0.3 },
    ], [lasts, actingOrder("seatOff", "standing"), { type: "contact", part: "seat", open: false, during: actingAt("standing") }, { type: "end", base: "standing" }],
    { before: [sat], fitted }), [], body);
    assert.deepEqual(carried("measured-scoot", body, shift, [
      { name: "lean", length: Base.measureScoot(shift, { end: "seatOff" }), fixed: true },
      { name: "seatOff", length: Base.measureScoot(shift, { start: "seatOff", end: "seatContact" }), fixed: true },
      { name: "seatContact", length: 0.3 },
    ], [
      lasts,
      // The performer's right is -X.
      { type: "travel", point: HIPS, along: { x: -1, y: 0, z: 0 }, from: actingEvent("start"), to: actingEvent("end"), minimum: 0.05 - SITE, maximum: 0.05 + SITE },
      { type: "end", base: "seated" },
    ], { before: [sat], fitted }), [], body);
  }
});

test("swim strokes in place in the water, as many cycles as it is told and as long as it measures", () => {
  for (const body of BODIES)
    for (const cycles of [1, 3]) {
      const swim = Base.swim<string>({ stroke: "frontCrawl", cycles, water: 1.2, start: "start", end: "end" });
      assert.deepEqual(carried(`swim-${cycles}`, body, swim, [{ name: "swimming", length: Base.measureSwim(swim), fixed: true }], [
        // Each stroke takes the hand ahead of the shoulder and back to the hip.
        {
          type: "swings", point: { type: "region", region: "palmLeft" }, along: AHEAD, count: cycles, least: 0.5,
          during: actingDuring("start", "end"),
        },
        { type: "end", base: "immersed" },
      ]), [], `${body}, ${cycles} cycles`);
    }
});

test("lap sits a body down on the thighs of somebody who sits", () => {
  for (const [body, under] of [["f-small", "m-average"], ["m-average", "f-small"]] as const) {
    const seating = Base.prepareSeating({ seat: { carrier: "chair", point: "seat" }, ...satDown.SITTING });
    const onLap = Base.lap<string>({ partner: "b", times: { forward: "forward", contact: "contact", seated: "seated" } });
    assert.deepEqual(playHumanOperand.feature({
      name: `base-lap-${body}`, location,
      // The one who sits below comes first, so the chair is of their size; the other stands before their knees.
      performers: [{ subject: "b", body: under }, { subject: "a", body, at: { x: 0, y: 0, z: 0.3 } }],
      fitted: (measure) => ({ props: satDown(measure).props }),
      composition: [
        Chain.subject("b", location).play({ ...humanBasePlay(seating.operation, seating.clock.phases), location, id: "below" })
          .play({ ...humanBasePlay(Base.support<string>({ contacts: [{ effector: { type: "pelvis" } }, { effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } }], ends: "seated" }),
            [{ name: "bearing", length: 4 }]), location, id: "bear" }),
        Chain.subject("a", location).play({ ...humanBasePlay(Base.stand<string>(), [{ name: "wait", length: 2.6 }]), location, id: "wait" })
          .play({ ...humanBasePlay(onLap, [
            { name: "descent", length: 0.9 }, { name: "forward", length: 0.6 }, { name: "contact", length: 0.5 }, { name: "seated", length: 0.5 },
          ]), location, id: "act" }),
      ],
      promises: [
        { type: "contact", subject: "a", part: "seat", with: "b", open: true, during: actingDuring("contact", "end") },
        { type: "past", point: { type: "joint", subject: "a", bone: "hips" }, of: { type: "joint", subject: "b", bone: "hips" }, along: UP, during: actingAt("end"), minimum: 0.05 },
      ],
    }, session), [], `${body} on ${under}`);
  }
});

test("nestle slides a lying body to its partner until the two regions meet, and leaves the stated gap", () => {
  const lying = Base.lieDown<string>({
    start: "start",
    route: [
      { posture: "kneel", time: "kneeContact" },
      { posture: "sitSide", time: "seatContact", legs: "left", touches: ["palmRight", "hipRight"] },
      { posture: "supine", time: "supine" },
    ],
  });
  const down = humanBasePlay(lying, [
    { name: "down", length: 1.2 }, { name: "kneeContact", length: 1.2 }, { name: "seatContact", length: 1.2 }, { name: "supine", length: 0.5 },
  ]);
  for (const body of BODIES)
    for (const gap of [0, 0.05])
      assert.deepEqual(playHumanOperand.feature({
        name: `base-nestle-${gap === 0 ? "touching" : "apart"}-${body}`, location,
        performers: [{ subject: "a", body }, { subject: "b", body: "m-average", at: { x: 0.8, y: 0, z: 0 } }],
        composition: [
          Chain.subject("a", location).play({ ...down, location, id: "lie" }).play({
            ...humanBasePlay(Base.nestle<string>({
              partner: "b", region: "shoulderLeft", partnerRegion: "shoulderRight", gap, start: "start", end: "there",
            }), [{ name: "sliding", length: 1.5 }, { name: "there", length: 0.5 }]), location, id: "act",
          }),
          Chain.subject("b", location).play({ ...down, location, id: "lie" })
            .play({ ...humanBasePlay(Base.support<string>({ contacts: [{ effector: { type: "back" } }], ends: "lying" }), [{ name: "resting", length: 2 }]), location, id: "rest" }),
        ],
        promises: [
          {
            type: "apart", a: { type: "region", subject: "a", region: "shoulderLeft" }, b: { type: "region", subject: "b", region: "shoulderRight" },
            during: actingDuring("there", "end"), minimum: Math.max(0, gap - SITE), maximum: gap + SITE,
          },
          { type: "travel", point: HIPS, along: { x: 1, y: 0, z: 0 }, from: actingEvent("start"), to: actingEvent("there"), minimum: 0.1 },
        ],
      }, session), [], `${body}, ${gap} m`);
});

test("stand sways the more the larger the sway is told, and not at all at zero", () => {
  const spread = (sway: number): number => {
    const played = session().motion.author.prepare({
      type: "performance", id: `base-sway-${sway * 1000}`, location,
      performers: [humanPerformer(location, "a", [humanBasePlay(Base.stand<string>({ sway }), [{ name: "standing", length: 30, fixed: true }])])],
    });
    if (!played.success) assert.fail(JSON.stringify(played.errors));
    const places = Array.from({ length: 121 }, (_, i) => readPerformance(played.value, i / 4).performers[0]!.root.position);
    const average = (of: (place: IAutoMovieVector3) => number): number => places.reduce((sum, place) => sum + of(place), 0) / places.length;
    const [x, z] = [average((place) => place.x), average((place) => place.z)];
    return Math.sqrt(average((place) => (place.x - x) ** 2 + (place.z - z) ** 2));
  };
  const [none, quiet, unsteady] = [spread(0), spread(0.003), spread(0.009)];
  assert.ok(none <= AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT, `${none} m of a still body`);
  // The same seed draws the same sway, so three times the size is three times the spread.
  assert.ok(quiet > 0.001 && Math.abs(unsteady / quiet - 3) < 0.3, `${quiet} and ${unsteady}`);
});
