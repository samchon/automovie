import { AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPartCrawl,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actingAt, actingDuring, actingEvent, actingOrder } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePoint } from "../../../../executable/cases/feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { socialActCase } from "../../../../executable/cases/internal/socialActCase";
import { stageBedside } from "../../../../executable/cases/internal/stageBedside";
import { AutoMovieMotionHumanBase as Base } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { humanBaseFilm } from "../../../../internal/test/motions/humanBaseFilm";
import { humanBasePlay } from "../../../../internal/test/motions/humanBasePlay";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";

const location = here();
const { carried, refused } = humanBaseFilm("floor-base", location, motionSession.file());

const BODIES = ["m-average", "f-small"] as const;
const SIDES = ["left", "right"] as const;
const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

/** The axes of a performer who faces +Z, whose left is +X. */
const UP = { x: 0, y: 1, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;
const BEHIND = { x: 0, y: 0, z: -1 } as const;
const LEFT = { x: 1, y: 0, z: 0 } as const;
const RIGHT = { x: -1, y: 0, z: 0 } as const;

const HIPS: IMotionFeaturePoint = { type: "joint", bone: "hips" };
const NECK: IMotionFeaturePoint = { type: "joint", bone: "neck" };
const MASS: IMotionFeaturePoint = { type: "mass" };
const HANDS = ["leftHand", "rightHand"] as const;
const FEET = ["leftFoot", "rightFoot"] as const;
type Limbs = IAutoMovieMotionHumanExerciseKey.ILimb;
type Limb = "leftHand" | "rightHand" | "leftLowerLeg" | "rightLowerLeg" | "leftFoot" | "rightFoot";

const other = (side: AutoMovieHumanSide): AutoMovieHumanSide => (side === "left" ? "right" : "left");
const soleOf = (side: AutoMovieHumanSide): IMotionFeaturePoint => ({ type: "socket", socket: side === "left" ? "soleLeft" : "soleRight" });
const share = (from: string, to: string, part: number): IMotionFeatureCase.IShare =>
  ({ type: "share", from: actingEvent(from), to: actingEvent(to), share: part });

/** One leg's angles, and those of the other. */
function legs(side: AutoMovieHumanSide, one: Limbs, rest: Limbs): Pick<IAutoMovieMotionHumanExerciseKey.IShape, AutoMovieHumanSide> {
  return side === "left" ? { left: one, right: rest } : { left: rest, right: one };
}

/** These parts bear on the floor, or none of them does. */
const bears = (parts: readonly Limb[], open: boolean, during: IMotionFeatureCase.Span): IMotionFeaturePromise[] =>
  parts.map((part) => ({ type: "contact", part, open, during }));

/** The line from one place to another points along a direction within these degrees. */
const points = (
  point: IMotionFeaturePoint, of: IMotionFeaturePoint, along: IAutoMovieVector3, during: IMotionFeatureCase.Span, degrees: number = 30,
): IMotionFeaturePromise => ({ type: "past", as: "share", point, of, along, during, minimum: Math.cos(degrees * Math.PI / 180) });

/** The breastbone lies over the upper back, or under it. */
const chest = (way: "up" | "down", during: IMotionFeatureCase.Span): IMotionFeaturePromise => points(
  { type: "region", region: "sternum" }, { type: "region", region: "upperBack" }, way === "up" ? UP : { x: 0, y: -1, z: 0 }, during, 45,
);

/** The body lies on this side, its other shoulder on top. */
const onSide = (side: AutoMovieHumanSide, during: IMotionFeatureCase.Span): IMotionFeaturePromise => points(
  { type: "joint", bone: `${other(side)}UpperArm` }, { type: "joint", bone: `${side}UpperArm` }, UP, during,
);

/** The hips go this far along a direction. */
const covers = (along: IAutoMovieVector3, from: string, to: string, metres: number): IMotionFeaturePromise => ({
  type: "travel", point: HIPS, along, from: actingEvent(from), to: actingEvent(to), minimum: metres - SITE, maximum: metres + SITE,
});

const FLOORED = { name: "down", length: 1.4 } as const;

/** On the back, over the seat. */
const LAIN = humanBasePlay(Base.lieDown<string>({
  start: "start", route: [{ posture: "sit", time: "seat" }, { posture: "supine", time: "there" }],
}), [FLOORED, { name: "seat", length: 1.4 }, { name: "there", length: 0.5 }]);

/** On the hands and knees. */
const ON_FOURS = humanBasePlay(Base.crawlDown<string>({ start: "start", palms: "palms", end: "rest", posture: "quadruped" }), [
  { name: "down", length: 2 }, { name: "palms", length: 1 }, { name: "rest", length: 0.5 },
]);

const CRAWL = { stride: 0.3, lift: 0.04, start: "start", settled: "settled" } as const;

test("crawl moves the pair it is told, over the pair that bears, as many strides as it counts", () => {
  const pairs = {
    diagonal: [["leftHand", "rightLowerLeg"], ["rightHand", "leftLowerLeg"]],
    paired: [["leftHand", "rightHand"], ["leftLowerLeg", "rightLowerLeg"]],
  } as const satisfies Record<IAutoMovieMotionHumanPartCrawl["props"]["pairing"], unknown>;
  for (const body of BODIES)
    for (const [pairing, count] of [["diagonal", 2], ["paired", 1]] as const) {
      const [first, second] = pairs[pairing];
      // The first pair is in the air in the middle of the first half of a cycle, the second in that of the other.
      const aloft = (cycle: number, half: 0 | 1): IMotionFeatureCase.IAt =>
        ({ type: "at", instants: [share("settled", "end", (cycle + 0.25 + half / 2) / count)] });
      assert.deepEqual(carried(`crawl-${pairing}`, body, Base.crawl<string>({
        ...CRAWL, chest: "down", rear: "knee", pairing, count, end: "end",
      }), [{ name: "settling", length: 1.5 }, { name: "settled", length: 1.6 * count }], [
        covers(AHEAD, "settled", "end", count * CRAWL.stride),
        chest("down", actingDuring("settled", "end")),
        ...Array.from({ length: count }, (_, cycle) => [
          ...bears(first, false, aloft(cycle, 0)), ...bears(second, true, aloft(cycle, 0)),
          ...bears(second, false, aloft(cycle, 1)), ...bears(first, true, aloft(cycle, 1)),
          { type: "height", bones: [first[0]], during: aloft(cycle, 0), minimum: CRAWL.lift - SITE } as const,
        ]).flat(),
      ]), [], `${body}, ${pairing}`);
    }
});

test("crawl on the feet stands up at its end, and one of no stride is refused", () => {
  const crawl = (count: number) => Base.crawl<string>({
    ...CRAWL, chest: "down", rear: "foot", pairing: "paired", count, end: "rising", exit: "standing",
  });
  const phases = [{ name: "settling", length: 1.5 }, { name: "settled", length: 1.6 }, { name: "rising", length: 1.5 }];
  for (const body of BODIES) {
    assert.deepEqual(carried("crawl-up", body, crawl(1), phases, [
      covers(AHEAD, "settled", "rising", CRAWL.stride),
      ...bears(HANDS, false, actingAt("end")), ...bears(FEET, true, actingDuring("rising", "end")),
      points(NECK, HIPS, UP, actingAt("end"), 10),
      { type: "end", base: "standing" },
    ]), [], body);
    assert.ok(refused("crawl-none", body, crawl(0), phases), body);
  }
});

test("prepareCrabWalk goes chest up on the hands and feet, feet first or head first, as far as it is told", () => {
  for (const body of BODIES)
    for (const [lead, count] of [["feet", 2], ["head", 1]] as const) {
      const [z, lift] = lead === "feet" ? [0.5, 0.03] : [-0.3, 0.06];
      const { clock, operation } = Base.prepareCrabWalk({ to: { x: 0, y: 0, z }, lead, count, lift, lower: 1.2, cycle: 1.4 });
      const aloft: IMotionFeatureCase.IAt = { type: "at", instants: [share("settled", "end", 0.25 / count)] };
      assert.deepEqual(carried(`crab-${lead}`, body, operation, clock.phases, [
        { type: "last", from: actingEvent("settled"), to: actingEvent("end"), minimum: 1.4 * count - 1e-6, maximum: 1.4 * count + 1e-6 },
        covers(AHEAD, "settled", "end", z),
        chest("up", actingDuring("settled", "end")),
        ...bears(["leftHand", "rightFoot"], false, aloft), ...bears(["rightHand", "leftFoot"], true, aloft),
        { type: "height", bones: ["leftHand"], during: aloft, minimum: lift - SITE },
        { type: "height", bones: ["hips"], during: actingDuring("settled", "end"), minimum: 0 },
      ]), [], `${body}, ${lead}`);
    }
});

test("prepareCrabWalk carries the pelvis at the height it is told and refuses a lead against its way", () => {
  const walk = { to: { x: 0, y: 0, z: 0.3 }, count: 1, lift: 0.04, lower: 1.2, cycle: 1.4 } as const;
  for (const body of BODIES) {
    for (const height of [0.18, 0.24]) {
      const { clock, operation } = Base.prepareCrabWalk({ ...walk, lead: "feet", height });
      assert.deepEqual(carried(`crab-height-${height * 100}`, body, operation, clock.phases, [{
        type: "past", point: HIPS, of: { type: "world", point: { x: 0, y: 0, z: 0 } }, along: UP, during: actingAt("settled", "end"),
        minimum: height - 0.01, maximum: height + 0.01, per: { measures: ["stature"] },
      }]), [], `${body}, ${height}`);
    }
    const contrary = Base.prepareCrabWalk({ ...walk, lead: "head" });
    assert.ok(refused("crab-contrary", body, contrary.operation, contrary.clock.phases), body);
  }
});

test("crawlDown goes on to the front when it is told, over the palms", () => {
  for (const body of BODIES)
    assert.deepEqual(carried("prone", body, Base.crawlDown<string>({ start: "start", palms: "palms", end: "rest", posture: "prone" }), [
      { name: "down", length: 2 }, { name: "palms", length: 1.5 }, { name: "rest", length: 0.5 },
    ], [
      actingOrder("palms", "rest"),
      ...bears(HANDS, false, actingAt("start")), ...bears(HANDS, true, actingAt("palms")),
      { type: "height", bones: ["hips", "chest"], during: actingDuring("rest", "end"), minimum: -SITE, maximum: SITE },
      chest("down", actingAt("rest")),
      { type: "end", base: "lying" },
    ]), [], body);
});

test("lieDown ends on the back, on either side, on the front or seated, as its last posture says", () => {
  const seat: IAutoMovieMotionHumanBase.IFloorStage<string> = { posture: "sit", time: "first" };
  const back: IAutoMovieMotionHumanBase.IFloorStage<string> = { posture: "supine", time: "second" };
  const there = actingAt("there");
  const level: IMotionFeaturePromise = { type: "past", as: "share", point: NECK, of: HIPS, along: UP, during: there, minimum: -0.35, maximum: 0.35 };
  const upright = points(NECK, HIPS, UP, there);
  const kneeOf = (side: AutoMovieHumanSide): IMotionFeaturePoint => ({ type: "joint", bone: `${side}LowerLeg` });
  const ankleOf = (side: AutoMovieHumanSide): IMotionFeaturePoint => ({ type: "joint", bone: `${side}Foot` });
  const ways: readonly (readonly [
    name: string, route: readonly IAutoMovieMotionHumanBase.IFloorStage<string>[], promises: readonly IMotionFeaturePromise[],
    base: IAutoMovieMotionHumanBase.Kind,
  ])[] = [
    // The head lies away from where the performer looked, and on the front it lies there.
    ["supine", [seat, { posture: "supine", time: "there" }], [level, chest("up", there), points(NECK, HIPS, BEHIND, there)], "lying"],
    ["prone", [{ posture: "kneel", time: "first" }, { posture: "quadruped", time: "second" }, { posture: "prone", time: "there" }],
      [level, chest("down", there), points(NECK, HIPS, AHEAD, there), ...bears(HANDS, true, actingAt("second"))], "lying"],
    ...SIDES.map((side) => [
      `on-${side}`, [seat, back, { posture: side === "left" ? "lateralLeft" : "lateralRight", time: "there" }], [level, onSide(side, there)], "lying",
    ] as const),
    ["long", [seat, { posture: "sitLong", time: "there" }],
      [upright, ...SIDES.map((side) => points(ankleOf(side), kneeOf(side), AHEAD, there))], "seated"],
    ["crossed", [seat, { posture: "sitCrossed", time: "there" }], [
      upright,
      { type: "past", point: kneeOf("left"), of: kneeOf("right"), along: LEFT, during: there, minimum: 0 },
      { type: "past", point: ankleOf("right"), of: ankleOf("left"), along: LEFT, during: there, minimum: 0 },
    ], "seated"],
    // The folded legs lie on the side that they are told.
    ...SIDES.map((side) => [
      `legs-${side}`, [seat, { posture: "sitSide", time: "there", legs: side }], [
        upright,
        ...SIDES.map((leg): IMotionFeaturePromise => ({
          type: "past", point: ankleOf(leg), of: HIPS, along: side === "left" ? LEFT : RIGHT, during: there, minimum: 0,
        })),
      ], "seated",
    ] as const),
  ];
  for (const body of BODIES)
    for (const [name, route, promises, base] of ways)
      assert.deepEqual(carried(`lie-${name}`, body, Base.lieDown<string>({ start: "start", route }), [
        FLOORED, { name: "first", length: 1.4 }, ...(route.length === 3 ? [{ name: "second", length: 1.4 }] : []), { name: "there", length: 0.5 },
      ], [
        actingOrder("first", "there"),
        { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("there"), maximum: -1, per: { measures: ["thigh"] } },
        ...promises, { type: "end", base },
      ]), [], `${body}, ${name}`);
});

test("lieOn turns onto the side of the edge it sat on, and onto the back from either edge", () => {
  for (const body of BODIES)
    for (const [edge, side] of [["leftSide", "left"], ["rightSide", "right"]] as const) {
      const { bed, performer } = stageBedside({
        edge, model: { location, height: body === "m-average" ? 0.39 : 0.35, mass: 40, thickness: 0.2 }, seed: 1, performer: { subject: "a", body },
      });
      const seating = Base.prepareSeating({ seat: { carrier: "bed", point: edge }, descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5 });
      const stage = { performer, props: [bed], before: [humanBasePlay(seating.operation, seating.clock.phases)] };
      // The head end of the bed is toward -Z.
      const along = points(NECK, HIPS, BEHIND, actingAt("there"));
      const on: IMotionFeaturePromise = { type: "contact", part: "back", with: "bed", open: true, during: actingDuring("there", "end") };
      assert.deepEqual(carried(`bed-side-${side}`, body, Base.lieOn<string>({
        prop: "bed", surface: "surface", edge, position: "lateral", start: "start", times: ["there"],
      }), [{ name: "turn", length: 1.8 }, { name: "there", length: 0.5 }], [on, along, onSide(side, actingAt("there")), { type: "end", base: "lying" }], stage),
      [], `${body}, ${side} side`);
      assert.deepEqual(carried(`bed-back-${side}`, body, Base.lieOn<string>({
        prop: "bed", edge, position: "supine", start: "start", times: ["side", "there"],
      }), [{ name: "turn", length: 1.8 }, { name: "side", length: 1.2 }, { name: "there", length: 0.5 }], [
        on, along, onSide(side, actingAt("side")), chest("up", actingAt("there")), { type: "end", base: "lying" },
      ], stage), [], `${body}, back from ${edge}`);
    }
});

test("prepareLogRoll turns over by half turns to either side, or to the place it is told", () => {
  const rolled = { type: "past", as: "share", point: NECK, of: HIPS, along: UP, during: actingAt("end"), minimum: -0.35, maximum: 0.35 } as const;
  for (const body of BODIES) {
    for (const [toward, halfTurns] of [["right", 1], ["left", 2], ["right", 2]] as const) {
      const { clock, operation } = Base.prepareLogRoll({ type: "halfTurns", toward, halfTurns, seconds: 1.5 * halfTurns });
      assert.deepEqual(carried(`log-${toward}-${halfTurns}`, body, operation, clock.phases, [
        // Half round a trunk is more than the depth of the chest, and each half turn adds as much.
        {
          type: "travel", point: HIPS, along: toward === "left" ? LEFT : RIGHT, from: actingEvent("start"), to: actingEvent("end"),
          minimum: halfTurns, maximum: 4 * halfTurns, per: { measures: ["chestDepth"] },
        },
        chest(halfTurns === 1 ? "down" : "up", actingAt("end")),
        onSide(toward, { type: "at", instants: [share("start", "end", 0.5 / halfTurns)] }),
        rolled, { type: "end", base: "lying" },
      ], { before: [LAIN] }), [], `${body}, ${halfTurns} to the ${toward}`);
    }
    for (const end of ["supine", "prone"] as const) {
      const to = { x: 1.2, y: 0, z: 0 };
      const { clock, operation } = Base.prepareLogRoll({ type: "to", to, toward: "left", end, seconds: 4 });
      assert.deepEqual(carried(`log-to-${end}`, body, operation, clock.phases, [
        // Only whole turns end on the asked side, so the place is met to half a turn's way.
        {
          type: "past", point: HIPS, of: { type: "world", point: to }, along: LEFT, during: actingAt("end"),
          minimum: -2, maximum: 2, per: { measures: ["chestDepth"] },
        },
        chest(end === "supine" ? "up" : "down", actingAt("end")), rolled,
      ], { before: [LAIN] }), [], `${body}, ${end}`);
    }
  }
});

test("roll folds the legs as far as the tuck says", () => {
  for (const body of BODIES)
    for (const knee of [100, 125])
      assert.deepEqual(carried(`tuck-${knee}`, body, Base.roll<string>({
        direction: "forward", start: "start", tucked: "tucked", rolled: "rolled", risen: "risen", tuck: { both: { hip: 115, knee } },
      }), [
        { name: "down", length: 0.8 }, { name: "tucked", length: 0.8 }, { name: "rolled", length: 0.6 }, { name: "risen", length: 0.4 },
      ], [
        ...SIDES.map((side): IMotionFeaturePromise => ({
          type: "bend", bone: `${side}LowerLeg`, axis: "flexion", during: { type: "at", instants: [share("tucked", "rolled", 0.5)] },
          minimum: knee - 5, maximum: knee + 5,
        })),
        { type: "end", base: "standing" },
      ]), [], `${body}, ${knee} degrees`);
});

test("tumble turns as often as it counts, over the back or about the upright axis", () => {
  for (const body of BODIES) {
    for (const turns of [1, 2])
      assert.deepEqual(carried(`tumble-${turns}`, body, Base.tumble<string>({
        axis: "transverse", turns, leave: "start", start: "tucked", end: "rolled", risen: "risen", posture: { both: { hip: 120, knee: 120 } },
      }), [
        { name: "down", length: 0.8 }, { name: "tucked", length: 0.9 * turns }, { name: "rolled", length: 0.6 }, { name: "risen", length: 0.4 },
      ], [
        // Every turn takes the hips over the neck once.
        ...Array.from({ length: turns }, (_, i) => i + 0.5).map((turn): IMotionFeaturePromise => ({
          type: "past", point: HIPS, of: NECK, along: UP, during: { type: "at", instants: [share("tucked", "rolled", turn / turns)] }, minimum: 0.05,
        })),
        { type: "end", base: "standing" },
      ]), [], `${body}, ${turns} turns`);
    // A quarter to the performer's left brings the left shoulder from +X to -Z.
    for (const [turns, along] of [[0.25, BEHIND], [-0.25, AHEAD]] as const)
      assert.deepEqual(carried(`spin-${turns > 0 ? "left" : "right"}`, body, Base.tumble<string>({
        axis: "vertical", turns, on: "soleLeft", start: "start", end: "end",
      }), [{ name: "spin", length: 1 }], [
        points({ type: "joint", bone: "leftUpperArm" }, { type: "joint", bone: "rightUpperArm" }, along, actingAt("end"), 5),
        // The sole that it turns on goes nowhere.
        { type: "travel", point: soleOf("left"), from: actingEvent("start"), to: actingEvent("end"), maximum: SITE },
        { type: "end", base: "standing" },
      ]), [], `${body}, ${turns}`);
  }
});

test("getUp steps up from the hands and knees over the foot that leads, and bears where a stage says", () => {
  for (const body of BODIES)
    for (const lead of SIDES) {
      const trail = other(lead);
      assert.deepEqual(carried(`up-${lead}`, body, Base.getUp<string>({
        lead, start: "start",
        route: [{ stage: "halfKneel", time: "half", posture: { trunk: { pitch: 10 }, ...legs(lead, { hip: 90, knee: 90 }, { hip: 0, knee: 90 }) } }, { stage: "stood", time: "stood", posture: {} }],
      }), [{ name: "up", length: 1.5 }, { name: "half", length: 1.5 }, { name: "stood", length: 0.4 }], [
        ...bears([`${lead}Foot`, `${trail}LowerLeg`], true, actingAt("half")),
        ...bears([...HANDS, `${lead}LowerLeg`], false, actingAt("half")),
        ...bears(FEET, true, actingDuring("stood", "end")),
        points(NECK, HIPS, UP, actingAt("end"), 10),
        { type: "end", base: "standing" },
      ], { before: [ON_FOURS] }), [], `${body}, ${lead}`);
      // One hand stays on the floor in the squat.
      assert.deepEqual(carried(`up-on-${lead}-hand`, body, Base.getUp<string>({
        lead, start: "start",
        route: [
          {
            stage: "squat", time: "squat", posture: { trunk: { pitch: 60 }, both: { hip: 120, knee: 110, shoulder: 80 } },
            bearing: [{ type: "foot", side: "left" }, { type: "foot", side: "right" }, { type: "hand", side: lead }],
          },
          { stage: "stood", time: "stood", posture: {} },
        ],
      }), [{ name: "up", length: 1.5 }, { name: "squat", length: 1.5 }, { name: "stood", length: 0.4 }], [
        ...bears([`${lead}Hand`, ...FEET], true, actingAt("squat")), ...bears([`${trail}Hand`], false, actingAt("squat")),
        ...bears(HANDS, false, actingAt("end")), { type: "end", base: "standing" },
      ], { before: [ON_FOURS] }), [], `${body}, on the ${lead} hand`);
    }
});

test("kneelDown holds the trunk it is told and takes a knee onto what it names", () => {
  const phases = [
    { name: "shift", length: 1 }, { name: "stepBack", length: 0.5 }, { name: "lowering", length: 0.5 },
    { name: "kneeContact", length: 0.5 }, { name: "settled", length: 1 },
  ];
  const times = { start: "stepBack", stepped: "lowering", contact: "kneeContact", settled: "settled" } as const;
  const block = socialActCase.fixture("block", AutoMovieArchetypePlyoBox.create({
    location, id: "block", kind: "wood", height: 0.1, width: 0.3, depth: 0.4, mass: 8,
  }), socialActCase.at(-0.1, 0, -0.35));
  for (const body of BODIES) {
    for (const pitch of [5, 30])
      assert.deepEqual(carried(`knee-lean-${pitch}`, body, Base.kneelDown<string>({ lead: "right", knees: "one", posture: { trunk: { pitch } }, times }), phases, [
        // The neck of an upright body stands seven degrees behind its hips.
        {
          type: "past", as: "share", point: NECK, of: HIPS, along: AHEAD, during: actingAt("settled"),
          minimum: Math.sin((pitch - 7 - 4) * Math.PI / 180), maximum: Math.sin((pitch - 7 + 4) * Math.PI / 180),
        },
        { type: "end", base: "kneeling" },
      ]), [], `${body}, ${pitch} degrees`);
    assert.deepEqual(carried("knee-on-block", body, Base.kneelDown<string>({
      lead: "right", knees: "one", posture: {}, times, on: socialActCase.siteOf("block", "surface"),
    }), phases, [
      { type: "contact", part: "rightLowerLeg", with: "block", open: true, during: actingDuring("settled", "end") },
      { type: "contact", part: "leftFoot", with: "ground", open: true, during: actingDuring("start", "end") },
      { type: "end", base: "kneeling" },
    ], { props: [block] }), [], `${body}, on the block`);
  }
});

test("prepareKneelTransition stays upright or sits back on the heels, by the seconds it is told", () => {
  for (const body of BODIES)
    for (const [kind, knee, pitch, pace] of [["one", "left", 0, 1], ["both", "right", 20, 1], ["sitBack", "left", 0, 1.5]] as const) {
      const { clock, operation } = Base.prepareKneelTransition({
        kind, knee, hold: 0.8, rise: false, step: 0.6, lower: 0.5, settle: 0.4, hands: "free", manner: { pace },
        posture: kind === "sitBack" ? { both: { hip: 80, knee: 150 } } : { trunk: { pitch } },
      });
      assert.deepEqual(clock.manner, { pace });
      const height: IMotionFeaturePromise.IPast = { type: "past", point: HIPS, of: { type: "joint", bone: `${knee}LowerLeg` }, along: UP, during: actingAt("settled") };
      assert.deepEqual(carried(`transition-${kind}`, body, operation, clock.phases, [
        ...bears([`${knee}LowerLeg`], true, actingDuring("settled", "end")),
        ...bears([`${other(knee)}LowerLeg`], kind !== "one", actingDuring("settled", "end")),
        // The hips stand a thigh over the knees of an upright kneel and come down to the heels in the other.
        kind === "sitBack" ? { ...height, maximum: 0.6, per: { measures: ["thigh"] } } : { ...height, minimum: 0.85, per: { measures: ["thigh"] } },
        { type: "end", base: "kneeling" },
      ]), [], `${body}, ${kind}`);
    }
});

test("supportOnClock bears on the hands, on the back or on one foot, and on nothing only in a flight", () => {
  const foot = (side: AutoMovieHumanSide) => ({ effector: { type: "foot", side } }) as const;
  const feet = SIDES.map(foot);
  const place = (side: AutoMovieHumanSide) => ({
    effector: { type: "hand", side }, target: { type: "surface", under: { x: side === "left" ? 0.2 : -0.2, y: 0, z: 0.4 } },
  }) as const;
  for (const body of BODIES) {
    assert.deepEqual(carried("on-hands", body, Base.supportOnClock<string>({
      stances: [{ time: "start", contacts: feet }, { time: "hands", contacts: [...feet, ...SIDES.map(place)] }],
      keys: [{ time: "hands", posture: { trunk: { pitch: 60 }, both: { hip: 125, knee: 120, shoulder: 80 } } }],
      ends: "crouched",
    }), [{ name: "down", length: 1.5 }, { name: "hands", length: 1 }], [
      ...bears(HANDS, false, actingAt("start")), ...bears([...HANDS, ...FEET], true, actingDuring("hands", "end")),
      { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("hands"), maximum: -1, per: { measures: ["shank"] } },
      ...SIDES.map((side): IMotionFeaturePromise => ({ type: "travel", point: soleOf(side), from: actingEvent("start"), to: actingEvent("end"), maximum: SITE })),
      { type: "end", base: "crouched" },
    ]), [], `${body}, hands`);
    assert.deepEqual(carried("on-back", body, Base.supportOnClock<string>({
      contacts: [{ effector: { type: "back" } }],
      keys: [{ time: "raised", posture: { pitch: -90, roll: 0, yaw: 0, lift: 0, joints: { leftUpperLeg: { flexion: 60 }, rightUpperLeg: { flexion: 60 } } } }],
      ends: "lying",
    }), [{ name: "raise", length: 1.5 }, { name: "raised", length: 1 }], [
      { type: "contact", part: "back", open: true, during: actingDuring("start", "end") },
      ...bears(FEET, false, actingAt("raised", "end")),
      { type: "height", bones: FEET, during: actingAt("raised"), minimum: 0.3 },
      { type: "travel", point: { type: "region", region: "upperBack" }, from: actingEvent("start"), to: actingEvent("end"), maximum: SITE },
      { type: "end", base: "lying" },
    ], { before: [LAIN] }), [], `${body}, back`);
    for (const side of SIDES) {
      const free = other(side);
      assert.deepEqual(carried(`on-${side}-foot`, body, Base.supportOnClock<string>({
        stances: [{ time: "start", contacts: feet }, { time: "lifted", contacts: [foot(side)] }],
        keys: [{ time: "lifted", posture: "entered" }, { time: "held", posture: legs(free, { hip: 50, knee: 70 }, {}) }],
        balance: "static", ends: "standing",
      }), [{ name: "shift", length: 1.2 }, { name: "lifted", length: 1 }, { name: "held", length: 1 }], [
        ...bears([`${free}Foot`], false, actingDuring("held", "end")), ...bears([`${side}Foot`], true, actingDuring("start", "end")),
        { type: "bend", bone: `${free}LowerLeg`, axis: "flexion", during: actingAt("held"), minimum: 60, maximum: 80 },
        // A body that stands still on one foot has its mass over that sole.
        { type: "apart", on: "floor", a: MASS, b: soleOf(side), during: actingAt("held"), maximum: 0.5, per: { measures: ["footLength"] } },
        { type: "end", base: "standing" },
      ]), [], `${body}, ${side} foot`);
    }
    assert.ok(refused("on-nothing", body, Base.supportOnClock<string>({
      stances: [{ time: "start", contacts: feet }, { time: "up", contacts: [] }], keys: [{ time: "up", posture: "entered" }], ends: "standing",
    }), [{ name: "stand", length: 0.5 }, { name: "up", length: 1 }]), body);
  }
});

test("support keeps the windows of its contacts and the steps of its stances", () => {
  for (const body of BODIES)
    for (const side of SIDES) {
      const x = side === "left" ? 0.2 : -0.2;
      assert.deepEqual(carried(`window-${side}`, body, Base.support<string>({
        contacts: [
          { effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } },
          { effector: { type: "hand", side }, target: { type: "surface", under: { x, y: 0, z: 0.35 } }, start: "on", end: "off" },
        ],
        keys: [
          { time: "on", posture: { trunk: { pitch: 60 }, both: { hip: 125, knee: 120, shoulder: 80 } } },
          { time: "off", posture: { trunk: { pitch: 60 }, both: { hip: 125, knee: 120, shoulder: 80 } } },
          { time: "end", posture: "entered" },
        ],
        ends: "standing",
      }), [{ name: "down", length: 1.5 }, { name: "on", length: 0.6 }, { name: "off", length: 1.5 }], [
        ...bears([`${side}Hand`], false, actingAt("start", "end")), ...bears([`${side}Hand`], true, actingDuring("on", "off")),
        {
          type: "past", point: { type: "socket", socket: side === "left" ? "palmLeft" : "palmRight" }, of: { type: "world", point: { x, y: 0, z: 0.35 } },
          along: UP, during: actingDuring("on", "off"), minimum: -SITE, maximum: SITE,
        },
        { type: "end", base: "standing" },
      ]), [], `${body}, ${side}`);
      // Each stance lasts as long as it says, and a foot that a stance moves goes to its place.
      const at = { x, y: 0, z: 0.25 };
      const stance = (z: number, duration: number) => ({
        duration,
        contacts: SIDES.map((foot) => ({
          part: foot === "left" ? "leftFoot" : "rightFoot", kind: "bear",
          target: { kind: "point", at: foot === side ? { ...at, z } : { x: foot === "left" ? 0.1 : -0.1, y: 0, z: 0 }, frame: "world" },
        } as const)),
      });
      assert.deepEqual(carried(`stances-${side}`, body, Base.support({
        stances: [stance(0, 0.6), stance(at.z, 0.8)], ends: { kind: "standing" },
      }), [{ name: "stances", length: 1.4, fixed: true }], [
        { type: "apart", on: "floor", a: soleOf(side), b: { type: "world", point: at }, during: actingAt("end"), maximum: SITE },
        { type: "travel", point: soleOf(other(side)), from: { type: "after", of: actingEvent("start"), seconds: 0.6 }, to: actingEvent("end"), maximum: SITE },
        { type: "end", base: "standing" },
      ]), [], `${body}, stances ${side}`);
    }
});
