import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanPartEnteredStanding,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  actingAt, actingDuring, actingEvent, actingOrder,
} from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePoint } from "../../../../executable/cases/feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { satDown } from "../../../../executable/cases/internal/satDown";
import {
  AutoMovieMotionHumanBase as Base,
  AutoMovieMotionHumanChain as Chain,
  AutoMovieMotionHumanEntry as Entry,
} from "../../../../index";
import { here } from "../../../../internal/test/here";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const location = here();

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(position: IAutoMovieVector3) {
  return { type: "world" as const, transform: { position, rotation: IDENTITY } };
}

function admit<P extends string>(
  operation:
    | IAutoMovieMotionHumanOperand<P | "start" | "end">
    | IAutoMovieMotionHumanPartEntered
    | IAutoMovieMotionHumanPartEnteredStanding,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
): IAutoMovieMotionPerformance {
  const direct = operation.type === "entered" || operation.type === "enteredStanding";
  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: `base-${operation.type}`,
    location,
    performers: [
      humanPerformer(location, "a", [{
        name: operation.type,
        law: {
          type: "human",
          timing: { type: "input" },
          base: direct ? operation : { type: "input", operation: operation.type, name: "base" },
          parts: [],
          policy: {},
        },
        binding: direct ? { timing: { phases } } : { timing: { phases }, operands: { base: operation } },
      }]),
    ],
  };
  const action = performance.performers[0]!.actions[0]!;
  assert.ok(action.program.type === "program");
  const compiled = motionSession().motion.author.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  return performance;
}

/** The bodies a base is played on. */
type Body = "m-average" | "f-small";
const BODIES: readonly Body[] = ["m-average", "f-small"];

const HIPS: IMotionFeaturePoint = { type: "joint", bone: "hips" };
const NECK: IMotionFeaturePoint = { type: "joint", bone: "neck" };
const UP = { x: 0, y: 1, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

/** The chair of the sitter's own size that a body sits down on, its front edge over their heels. */
const chairOf = (measure: IAutoMovieBodyMeasure): readonly IAutoMovieMotionPerformance.IProp[] => satDown(measure).props;
const CHAIR = { carrier: "chair", point: "seat" } as const;

/** Play an operation as what carries the body, twice, and list every promise it breaks. */
function carried<P extends string>(
  name: string,
  body: Body,
  operation: IAutoMovieMotionHumanOperand<P | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
  promises: readonly IMotionFeaturePromise[],
  props?: typeof chairOf,
  before: readonly IAutoMovieMotionHumanPlay[] = [],
): string[] {
  return playHumanOperand.feature({
    name: `${name}-${body}`, location, promises,
    performers: [{ subject: "a", body }],
    ...(props === undefined ? {} : { fitted: (measure: IAutoMovieBodyMeasure) => ({ props: props(measure) }) }),
    composition: [...before, borne(name, operation, phases)].reduce(
      (chain, play, i) => chain.play({ ...play, location, id: i === before.length ? "act" : `before${i}` }),
      Chain.subject("a"),
    ),
  });
}

/** An action whose body one operation carries. */
function borne<P extends string>(
  name: string,
  operation:
    | IAutoMovieMotionHumanOperand<P | "start" | "end">
    | IAutoMovieMotionHumanPartEntered
    | IAutoMovieMotionHumanPartEnteredStanding,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
): IAutoMovieMotionHumanPlay {
  const direct = operation.type === "entered" || operation.type === "enteredStanding";
  return {
    name,
    law: {
      type: "human", timing: { type: "input" },
      base: direct ? operation : { type: "input", operation: operation.type, name: "base" },
      parts: [], policy: {},
    },
    binding: direct ? { timing: { phases } } : { timing: { phases }, operands: { base: operation } },
  };
}

/** A point keeps its place over a stretch of the action. */
const stays = (point: IMotionFeaturePoint, from = "start", to = "end"): IMotionFeaturePromise =>
  ({ type: "travel", point, from: actingEvent(from), to: actingEvent(to), maximum: SITE });
const SOLES = (["soleLeft", "soleRight"] as const).map((region): IMotionFeaturePoint => ({ type: "region", region }));

describe("AutoMovieMotionHumanBase", () => {
  const SITTING = [
    { name: "descent", length: 0.9 }, { name: "forward", length: 0.6 },
    { name: "contact", length: 0.5 }, { name: "seated", length: 0.5 },
  ] as const;
  const sitting = (lean: number) => Base.sitDown<"descent" | "forward" | "contact" | "seated" | "start" | "end">({
    seat: CHAIR, times: { forward: "forward", contact: "contact", seated: "seated" },
    lean: { pitch: lean, roll: 0, yaw: 0, lift: 0, joints: {} },
  });
  const seated: readonly IMotionFeaturePromise[] = [
    actingOrder("forward", "contact", "seated"),
    { type: "contact", part: "seat", open: false, during: actingAt("start", "forward") },
    { type: "contact", part: "seat", with: "chair", open: true, during: actingDuring("contact", "end") },
    { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("seated"), maximum: -0.25 },
    ...(["soleLeft", "soleRight"] as const).map((region): IMotionFeaturePromise => ({
      type: "travel", point: { type: "region", region }, from: actingEvent("start"), to: actingEvent("end"), maximum: SITE,
    })),
    { type: "end", base: "seated" },
  ];

  test("sitDown lowers the hips onto the seat over soles that stay, for any body", () => {
    for (const body of BODIES)
      assert.deepEqual(carried("sit", body, sitting(35), SITTING, seated, chairOf), [], body);
  });

  test("sitDown bends the trunk on the way down as far as it is told", () => {
    // The neck stands seven degrees behind the hips of an upright body.
    for (const [lean, range] of [[50, { minimum: Math.sin(35 * Math.PI / 180) }], [20, { maximum: Math.sin(20 * Math.PI / 180) }]] as const)
      assert.deepEqual(carried(`sit-lean-${lean}`, "m-average", sitting(lean), SITTING, [
        { type: "past", as: "share", point: NECK, of: HIPS, along: AHEAD, during: actingAt("forward"), ...range },
      ], chairOf), [], `${lean} degrees`);
  });

  test("lap declares the partner's thighs as the seat, with the author's lean and rest", () => {
    const lean = { pitch: 20, roll: 0, yaw: 0, lift: 0, joints: {} };
    const posture = { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: { head: { flexion: 10 } } };
    const times = { forward: "forward", contact: "contact", seated: "seated" } as const;
    const operation = Base.lap<"descent" | "forward" | "contact" | "seated">({ partner: "b", times, lean, posture });
    assert.deepEqual(operation, Base.sitDown({ seat: { type: "place", name: "lap", entity: "b" }, times, lean, posture }));
    assert.deepEqual(operation.props.keys, [{ time: "forward", posture: lean }, { time: "seated", posture }]);
    admit(operation, SITTING);
  });

  /** Sitting down on the chair, as an action before the one under test. */
  const sat = borne("sit", sitting(35), SITTING);

  /** Lying down on the back over the knees and the right hip, as an action before. */
  const LYING = [
    { name: "down", length: 1.2 }, { name: "kneeContact", length: 1.2 },
    { name: "seatContact", length: 1.2 }, { name: "supine", length: 0.5 },
  ] as const;
  const lying = Base.lieDown<"down" | "kneeContact" | "seatContact" | "supine" | "start" | "end">({
    start: "start",
    route: [
      { posture: "kneel", time: "kneeContact" },
      { posture: "sitSide", time: "seatContact", legs: "left", touches: ["palmRight", "hipRight"] },
      { posture: "supine", time: "supine" },
    ],
  });
  const lain = borne("lie", lying, LYING);

  test("the held bases keep a seated, a kneeling and a lying body, and refuse one that stands", () => {
    const hold = [{ name: "hold", length: 0.5 }] as const;
    for (const body of BODIES)
      for (const [name, base, before, kind] of [
        ["seat", Base.seat(), sat, "seated"],
        ["stationary-seat", Base.requireStationarySeatAndFeet(), sat, "seated"],
        ["kneel", Base.kneel(), borne("knee", onKnee("right").operation, KNEELING), "kneeling"],
        ["lie", Base.lie(), lain, "lying"],
      ] as const) {
        const composition = (plays: readonly IAutoMovieMotionHumanPlay[]) => plays.reduce(
          (chain, play, i) => chain.play({ ...play, location, id: i === plays.length - 1 ? "act" : `before${i}` }), Chain.subject("a"));
        const performers = [{ subject: "a", body }];
        const held = borne(name, base, hold);
        assert.deepEqual(playHumanOperand.feature({
          name: `held-${name}-${body}`, location, performers, composition: composition([before, held]),
          ...(kind === "seated" ? { fitted: (measure: IAutoMovieBodyMeasure) => ({ props: chairOf(measure) }) } : {}),
          promises: [stays(HIPS), stays(NECK), { type: "end", base: kind }],
        }), [], `${name}, ${body}`);
        const refused = motionSession().motion.author.prepare(admit(base, hold));
        assert.ok(!refused.success && refused.errors[0]?.kind === "parameter", `a standing body keeps ${name}`);
      }
  });

  test("dip and footwork move the hips and one foot by what they are told over a foot that stays", () => {
    for (const body of BODIES) {
      assert.deepEqual(carried("dip", body, Base.dip<"down" | "deepest" | "start" | "end">({
        times: { start: "start", deepest: "deepest", end: "end" }, depth: 0.12,
      }), [{ name: "down", length: 0.4 }, { name: "deepest", length: 0.4 }], [
        { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("deepest"), minimum: -0.12 - SITE, maximum: -0.12 + SITE },
        stays(HIPS), ...SOLES.map((sole) => stays(sole, "start", "deepest")),
        { type: "end", base: "standing" },
      ]), [], body);
      assert.deepEqual(carried("step", body, Base.footwork<"ready" | "leave" | "land" | "start" | "end">({
        start: "start", end: "end", lift: 0.05,
        steps: [{
          side: "right", leave: "leave", time: "land", point: "sole", kept: true,
          target: { type: "proportional", of: { type: "site", site: "soleRight" }, axes: "heading", z: { metres: 0.2 } },
        }],
      }), [{ name: "ready", length: 0.3 }, { name: "leave", length: 0.5 }, { name: "land", length: 0.4 }], [
        { type: "travel", point: SOLES[1]!, along: AHEAD, from: actingEvent("start"), to: actingEvent("land"), minimum: 0.2 - SITE, maximum: 0.2 + SITE },
        { type: "travel", point: HIPS, along: AHEAD, from: actingEvent("start"), to: actingEvent("land"), minimum: 0.02 },
        stays(SOLES[0]!), stays(SOLES[1]!, "land"),
        { type: "contact", part: "rightFoot", open: false, during: { type: "at", instants: [{ type: "share", from: actingEvent("leave"), to: actingEvent("land"), share: 0.5 }] } },
        { type: "end", base: "standing" },
      ]), [], body);
    }
  });

  test("standUp and scoot leave the seat at seatOff, the one to its feet and the other along the seat", () => {
    for (const body of BODIES) {
      assert.deepEqual(carried("stand-up", body, Base.standUp<"lean" | "seatOff" | "standing" | "start" | "end">({
        times: { seatOff: "seatOff", standing: "standing" },
      }), [{ name: "lean", length: 0.9 }, { name: "seatOff", length: 1.25 }, { name: "standing", length: 0.35 }], [
        { type: "contact", part: "seat", open: true, during: actingAt("start") },
        { type: "contact", part: "seat", open: false, during: actingAt("standing") },
        { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("standing"), minimum: 0.25 },
        ...SOLES.map((sole) => stays(sole)),
        { type: "end", base: "standing" },
      ], chairOf, [sat]), [], body);
      assert.deepEqual(carried("scoot", body, Base.scoot<"lean" | "seatOff" | "seatContact" | "start" | "end">({
        times: { seatOff: "seatOff", seatContact: "seatContact" }, by: 0.05, side: "left",
      }), [{ name: "lean", length: 0.2 }, { name: "seatOff", length: 0.5 }, { name: "seatContact", length: 0.3 }], [
        // The performer's left is +X.
        { type: "travel", point: HIPS, along: { x: 1, y: 0, z: 0 }, from: actingEvent("start"), to: actingEvent("end"), minimum: 0.05 - SITE, maximum: 0.05 + SITE },
        { type: "contact", part: "seat", open: true, during: actingAt("start", "seatContact", "end") },
        ...SOLES.map((sole) => stays(sole)),
        { type: "end", base: "seated" },
      ], chairOf, [sat]), [], body);
    }
  });

  test("lieDown, prepareLogRoll and getUp take a body to its back, over onto its front and to its feet", () => {
    for (const body of BODIES) {
      assert.deepEqual(carried("lie", body, lying, LYING, [
        actingOrder("kneeContact", "seatContact", "supine"),
        { type: "contact", part: "back", open: true, during: actingDuring("supine", "end") },
        { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("supine"), maximum: -0.6 },
        { type: "end", base: "lying" },
      ]), [], body);
      const roll = Base.prepareLogRoll({ type: "halfTurns", toward: "left", halfTurns: 1, seconds: 1.2 });
      assert.deepEqual(carried("log-roll", body, roll.operation, roll.clock.phases, [
        { type: "last", from: actingEvent("rolling"), to: actingEvent("end"), minimum: 1.2 - 1e-6, maximum: 1.2 + 1e-6 },
        // It rolls to its own left, which is +X, and lies face down.
        { type: "travel", point: HIPS, along: { x: 1, y: 0, z: 0 }, from: actingEvent("start"), to: actingEvent("end"), minimum: 0.1 },
        { type: "contact", part: "back", open: false, during: actingAt("end") },
        { type: "end", base: "lying" },
      ], undefined, [lain]), [], body);
      const stages = [
        { stage: "sit", time: "sit", posture: { both: { hip: 90, knee: 90 } } },
        { stage: "squat", time: "squat", posture: { trunk: { pitch: 30 }, both: { hip: 110, knee: 115 } } },
        { stage: "stood", time: "stood", posture: { trunk: { pitch: 0 } } },
      ] as const;
      const rise = Base.getUp<"up" | "sit" | "squat" | "stood" | "start" | "end">({ lead: "right", start: "start", route: stages });
      assert.deepEqual(carried("get-up", body, rise, [
        { name: "up", length: 1.2 }, { name: "sit", length: 1.2 }, { name: "squat", length: 1.2 }, { name: "stood", length: 0.2 },
      ], [
        actingOrder("sit", "squat", "stood"),
        { type: "contact", part: "seat", open: true, during: actingAt("sit") },
        { type: "contact", part: "seat", open: false, during: actingAt("stood") },
        { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("stood"), minimum: 0.6 },
        { type: "end", base: "standing" },
      ], undefined, [lain]), [], body);
    }
    // A stance may bear on other parts than those it is named for.
    const bearing = [{ type: "pelvis" }, { type: "hand", side: "left" }] as const;
    const uneven = Base.getUp<"sit">({ lead: "right", start: "sit", route: [{ stage: "sit", time: "sit", posture: {}, bearing }] });
    assert.deepEqual(uneven.props.stances, [{ time: "sit", contacts: bearing.map((effector) => ({ effector })) }]);
  });

  test("crawlDown and prepareCrabWalk bring the hands to the floor and carry the body on them", () => {
    for (const body of BODIES) {
      const hands = ["leftHand", "rightHand"] as const;
      assert.deepEqual(carried("crawl-down", body, Base.crawlDown<"down" | "palms" | "rest" | "start" | "end">({
        start: "start", palms: "palms", end: "rest", posture: "quadruped",
      }), [{ name: "down", length: 2 }, { name: "palms", length: 1 }, { name: "rest", length: 0.5 }], [
        ...hands.map((part): IMotionFeaturePromise => ({ type: "contact", part, open: true, during: actingAt("palms", "rest", "end") })),
        ...hands.map((part): IMotionFeaturePromise => ({ type: "contact", part, open: false, during: actingAt("start") })),
        { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("rest"), maximum: -0.3 },
      ]), [], body);
      const crab = Base.prepareCrabWalk({
        to: { x: 0, y: 0, z: -0.35 }, lead: "feet", backbend: false, height: 0.22, count: 1, lift: 0.04, lower: 1, cycle: 1.2,
      });
      assert.deepEqual(carried("crab", body, crab.operation, crab.clock.phases, [
        ...hands.map((part): IMotionFeaturePromise => ({ type: "contact", part, open: true, during: actingAt("settled") })),
        { type: "travel", point: HIPS, along: AHEAD, from: actingEvent("settled"), to: actingEvent("end"), minimum: -0.35 - SITE, maximum: -0.35 + SITE },
        { type: "last", from: actingEvent("settled"), to: actingEvent("end"), minimum: 1.2 - 1e-6, maximum: 1.2 + 1e-6 },
      ]), [], body);
    }
  });

  test("lower brings the palm to the low point and the body up again, by either hand", () => {
    for (const body of BODIES)
      for (const hand of ["left", "right"] as const) {
        const at = { x: hand === "left" ? 0.15 : -0.15, y: 0.4, z: 0.3 };
        assert.deepEqual(carried(`lower-${hand}`, body, Base.lower<"down" | "deepest" | "start" | "end">({
          hand, goal: world(at), strategy: "squat", times: { start: "start", deepest: "deepest", end: "end" },
        }), [{ name: "down", length: 1 }, { name: "deepest", length: 1 }], [
          {
            type: "meet", a: { type: "socket", socket: hand === "left" ? "palmLeft" : "palmRight" },
            b: { type: "world", point: at }, during: actingAt("deepest"),
          },
          { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("deepest"), maximum: -0.05 },
          stays(HIPS), ...SOLES.map((sole) => stays(sole, "start", "deepest")),
          { type: "end", base: "standing" },
        ]), [], `${body}, ${hand}`);
      }
  });

  test("brace widens and lowers the stance before the push comes", () => {
    for (const body of BODIES)
      assert.deepEqual(carried("brace", body, Base.brace<"set" | "braced" | "start" | "end">(
        { time: "braced", kind: "push" }, { target: { kind: "point", at: { x: 0, y: 1.2, z: 1 }, frame: "world" } },
      ), [{ name: "set", length: 0.6 }, { name: "braced", length: 0.6 }], [
        { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("braced"), maximum: -0.02 },
        {
          type: "apart", on: "floor", a: { type: "socket", socket: "ballLeft" }, b: { type: "socket", socket: "ballRight" },
          during: actingAt("braced"), minimum: 2.2, per: { measures: ["hipHalfWidth"] },
        },
        ...SOLES.map((sole) => stays(sole, "braced")),
      ]), [], body);
  });

  test("supportOnClock takes both feet off the floor for the flight and lands on them", () => {
    const feet = [{ effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } }] as const;
    // A flight of 0.3 s leaves the floor at g t / 2 = 1.47 m/s. A push of 0.25 s that starts at rest and never
    // backs up needs a third of 1.47 m/s times 0.25 s, 0.12 m; a crouch by 0.085 of the stature is 0.13 m or more.
    const crouched = { pitch: 0, roll: 0, yaw: 0, lift: -0.085, joints: {} } as const;
    const hop = Base.supportOnClock<"crouch" | "push" | "up" | "down" | "absorbed" | "start" | "end">({
      stances: [{ time: "start", contacts: feet }, { time: "up", contacts: [] }, { time: "down", contacts: feet }],
      flights: [{ start: "up", end: "down" }],
      keys: [
        { time: "push", posture: crouched, stop: true },
        { time: "up", posture: "entered", stop: false }, { time: "down", posture: "entered", stop: false },
        { time: "absorbed", posture: crouched, stop: true }, { time: "end", posture: "entered" },
      ],
      balance: "free", ends: "standing",
    });
    for (const body of BODIES)
      assert.deepEqual(carried("hop", body, hop, [
        { name: "crouch", length: 0.5 }, { name: "push", length: 0.25 }, { name: "up", length: 0.3 },
        { name: "down", length: 0.25 }, { name: "absorbed", length: 0.5 },
      ], [
        {
          type: "height", bones: ["leftFoot", "rightFoot"], minimum: 0,
          during: { type: "at", instants: [{ type: "share", from: actingEvent("up"), to: actingEvent("down"), share: 0.5 }] },
        },
        { type: "contact", part: "leftFoot", open: true, during: actingAt("start", "down", "end") },
        // Free fall over 0.3 s rises gt²/8.
        {
          type: "travel", point: { type: "mass" }, measure: "height", from: actingEvent("up"),
          to: { type: "share", from: actingEvent("up"), to: actingEvent("down"), share: 0.5 },
          minimum: 9.80665 * 0.09 / 8 - 0.01, maximum: 9.80665 * 0.09 / 8 + 0.01,
        },
        { type: "end", base: "standing" },
      ]), [], body);
  });

  test("fly carries the root along its route through the air", () => {
    for (const body of BODIES)
      assert.deepEqual(carried("fly", body, Base.fly<"flight" | "start" | "end">({
        route: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 2 }], start: "start", end: "end",
      }), [{ name: "flight", length: 2 }], [
        { type: "travel", point: { type: "root" }, along: AHEAD, from: actingEvent("start"), to: actingEvent("end"), minimum: 2 - SITE, maximum: 2 + SITE },
        { type: "travel", point: { type: "root" }, measure: "height", from: actingEvent("start"), to: actingEvent("end"), minimum: 1 - SITE, maximum: 1 + SITE },
        { type: "contact", part: "leftFoot", open: false, during: { type: "at", instants: [{ type: "share", from: actingEvent("start"), to: actingEvent("end"), share: 0.5 }] } },
        { type: "end", base: "airborne" },
      ]), [], body);
  });

  test("travel walks each body to its place in the time route gives it", () => {
    const walk = Base.travel<"walk" | "start" | "end">({
      target: world({ x: 0, y: 0, z: 1.2 }), start: "start", end: "end",
    });
    for (const body of BODIES)
      assert.deepEqual(carried("travel", body, walk, [{ name: "walk", length: Base.route(walk), fixed: true }], [
        { type: "travel", point: { type: "root" }, along: AHEAD, from: actingEvent("start"), to: actingEvent("end"), minimum: 1.15, maximum: 1.25 },
        { type: "last", from: actingEvent("start"), to: actingEvent("end"), minimum: 0.6, maximum: 3 },
        { type: "end", base: "standing" },
      ]), [], body);
  });

  const KNEELING = [
    // The weight goes onto the staying foot before the other one steps back.
    { name: "shift", length: 1 }, { name: "stepBack", length: 0.5 }, { name: "lowering", length: 0.5 },
    { name: "kneeContact", length: 0.5 }, { name: "settled", length: 1 },
  ] as const;
  const onKnee = (lead: AutoMovieHumanSide) => {
    const trail = lead === "left" ? "right" : "left";
    return {
      operation: Base.kneelDown<"shift" | "stepBack" | "lowering" | "kneeContact" | "settled" | "start" | "end">({
        lead, knees: "one", posture: {},
        times: { start: "stepBack", stepped: "lowering", contact: "kneeContact", settled: "settled" },
      }),
      promises: [
        actingOrder("stepBack", "lowering", "kneeContact", "settled"),
        { type: "contact", part: `${lead}LowerLeg`, open: false, during: actingAt("stepBack", "lowering") },
        { type: "contact", part: `${lead}LowerLeg`, open: true, during: actingDuring("settled", "end") },
        {
          type: "past", point: { type: "joint", bone: `${lead}LowerLeg` }, of: { type: "world", point: { x: 0, y: 0, z: 0 } },
          along: UP, during: actingDuring("settled", "end"), maximum: 1.5, per: { measures: ["shankRadius"] },
        },
        {
          type: "travel", point: { type: "socket", socket: trail === "left" ? "soleLeft" : "soleRight" },
          from: actingEvent("start"), to: actingEvent("end"), maximum: SITE,
        },
        { type: "end", base: "kneeling" },
      ] satisfies readonly IMotionFeaturePromise[],
    };
  };

  test("kneelDown sets the leading knee on the floor beside a foot that stays, on either side", () => {
    for (const body of BODIES)
      for (const lead of ["left", "right"] as const) {
        const { operation, promises } = onKnee(lead);
        assert.deepEqual(carried(`kneel-${lead}`, body, operation, KNEELING, promises), [], `${body}, ${lead}`);
      }
  });

  test("prepareKneelTransition brings one knee or both down, the hands where they are told, and up again", () => {
    for (const body of BODIES)
      for (const kind of ["one", "both"] as const)
        for (const hands of [0.5, "free"] as const) {
          const { clock, operation } = Base.prepareKneelTransition({
            kind, knee: "right", hold: 1, rise: true, step: 0.5, lower: 0.5, settle: 0.5, posture: {}, hands,
          });
          const resting = kind === "one" ? ["left"] as const : ["left", "right"] as const;
          assert.deepEqual(carried(`kneel-${kind}-${hands}`, body, operation, clock.phases, [
            { type: "last", from: actingEvent("settled"), to: actingEvent("kneeOff"), minimum: 1 - 1e-6, maximum: 1 + 1e-6 },
            { type: "contact", part: "rightLowerLeg", open: true, during: actingAt("settled") },
            { type: "contact", part: "leftLowerLeg", open: kind === "both", during: actingAt("settled") },
            { type: "contact", part: "rightLowerLeg", open: false, during: actingAt("end") },
            // A resting palm lies on the front of its own thigh above the knee.
            ...(hands === "free" ? [] : resting).map((side): IMotionFeaturePromise => ({
              type: "apart",
              a: { type: "region", region: side === "left" ? "palmLeft" : "palmRight" },
              b: { type: "joint", bone: `${side}LowerLeg` },
              during: actingAt("settled", "kneeOff"), maximum: 1.5, per: { measures: ["hand"] },
            })),
            { type: "travel", point: HIPS, measure: "height", from: actingEvent("start"), to: actingEvent("end"), minimum: -SITE, maximum: SITE },
            { type: "end", base: "standing" },
          ]), [], `${body}, ${kind}, ${hands}`);
        }
  });

  test("entered, enteredStanding and stand hold the standing root and enforce entry base requirements", () => {
    const hold = [{ name: "hold", length: 0.5, fixed: true }] as const;
    for (const op of [
      Base.entered(),
      Base.entered({ require: Entry.base(["standing"]) }),
      Base.enteredStanding(),
      Base.stand(),
    ]) {
      const prepared = motionSession().motion.author.prepare(admit(op, hold));
      if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
      const start = readPerformance(prepared.value, 0).performers[0]!.root.position;
      const end = readPerformance(prepared.value, 0.5).performers[0]!.root.position;
      assert.ok(
        AutoMovieGeometryVector3.distance(start, end) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      );
    }

    const refused = motionSession().motion.author.prepare(
      admit(Base.entered({ require: Entry.base(["seated"]) }), hold),
    );
    assert.equal(refused.success, false);
    assert.equal(refused.errors[0]?.kind, "parameter");
  });

  test("dip lowers the hips over planted feet and returns deterministically", () => {
    const phases = [
      { name: "down", length: 0.4, fixed: true, event: false },
      { name: "deepest", length: 0.4, fixed: true },
    ] as const;
    const op = Base.dip<"down" | "deepest" | "start" | "end">({
      times: { start: "start", deepest: "deepest", end: "end" },
      depth: 0.12,
    });
    const performance = admit(op, phases);
    const first = motionSession().motion.author.prepare(performance);
    const second = motionSession().motion.author.prepare(performance);
    if (!first.success) assert.fail(JSON.stringify(first.errors));
    if (!second.success) assert.fail(JSON.stringify(second.errors));
    const startY = readPerformance(first.value, 0).performers[0]!.root.position.y;
    const midY = readPerformance(first.value, 0.4).performers[0]!.root.position.y;
    const endY = readPerformance(first.value, 0.8).performers[0]!.root.position.y;
    assert.ok(Math.abs(midY - startY + 0.12) <= SITE, `midY ${midY} vs startY ${startY}`);
    assert.ok(Math.abs(endY - startY) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
    assert.deepEqual(
      readPerformance(first.value, 0.4).performers[0]!.root,
      readPerformance(second.value, 0.4).performers[0]!.root,
    );
  });

  test("travel and route walk straight to the destination with explicit step parameters", () => {
    const target = world({ x: 0, y: 0, z: 1.2 });
    const travel = Base.travel<"walk" | "start" | "end">({
      target,
      steps: { lead: "right", length: 0.6, period: 0.6, swing: 0.4, lift: 0.05 },
      start: "start",
      end: "end",
    });
    const performance = admit(travel, [
      { name: "walk", length: Base.route(travel), fixed: true, event: false },
    ]);
    const prepared = motionSession().motion.author.prepare(performance);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    assert.equal(prepared.value.actions[0]?.exitBase, "standing");
    const end = readPerformance(prepared.value, prepared.value.interval.end).performers[0]!.root.position;
    assert.ok(AutoMovieGeometryVector3.horizontalDistance(end, target.transform.position) <= 0.05);
  });

  test("seating, kneeling, rising, support and floor-transition builders declare valid operations", () => {
    assert.deepEqual(Base.requireStationarySeatAndFeet(), {
      type: "entered",
      props: { require: { base: "seated", stationary: true } },
    });
    assert.deepEqual(Base.seat(), { type: "entered", props: { require: { base: "seated" } } });
    assert.deepEqual(Base.kneel(), { type: "entered", props: { require: { base: "kneeling" } } });
    assert.deepEqual(Base.lie(), { type: "entered", props: { require: { base: "lying" } } });

    const seat = { at: { x: 0, y: 0.45, z: -0.1 }, yaw: 0, depth: 0.45 };
    const seating = Base.prepareSeating({ seat, descent: 0.5, forward: 0.4, settle: 0.3, hold: 0.5 });
    assert.deepEqual(seating.operation, Base.sitDown({
      seat, times: { forward: "forward", contact: "seatContact", seated: "seated" },
    }));
    assert.deepEqual(seating.clock.phases.map(({ name, length }) => [name, length]),
      [["descent", 0.5], ["forward", 0.4], ["seatContact", 0.3], ["seated", 0.5]]);
    admit(seating.operation, seating.clock.phases);

    const car = Base.carEntry({
      seat,
      approach: world({ x: 0.6, y: 0, z: 0 }),
      first: "foot",
      settling: 0.3,
      transfer: 0.4,
      swing: 0.4,
      hold: 0.5,
    });
    assert.equal(car.operation.type, "sided");
    admit(car.operation, car.clock.phases);

    const rise = Base.standUp<"seatOff" | "standing">({ times: { seatOff: "seatOff", standing: "standing" } });
    assert.deepEqual(Base.measureRise(rise, { end: "seatOff" }), { type: "operation", operation: rise, end: "seatOff" });

    const kneeling = { kind: "one", knee: "left", hold: 0.5, rise: false, step: 0.3, lower: 0.4, settle: 0.2, posture: {} } as const;
    assert.deepEqual(Base.prepareKneelTransition({ ...kneeling, hands: 0.8 }).operation.props.selfContacts!
      .map(({ on }) => "inset" in on ? on.inset : undefined), [0.8]);
    assert.deepEqual(Base.prepareKneelTransition({ ...kneeling, hands: "free" }).operation.props.selfContacts, []);
    const stool = { type: "site", entity: "stool", site: "top" } as const;
    const crossed = Base.prepareSeating({ seat, descent: 0.5, forward: 0.4, settle: 0.3, hold: 0.5,
      cross: { side: "right", duration: 0.6, target: stool } });
    assert.deepEqual(crossed.operation.props.contacts!.filter(({ effector }) => effector.type === "foot"), [
      { effector: { type: "foot", side: "right" }, end: "seated" }, { effector: { type: "foot", side: "left" } },
      { effector: { type: "foot", side: "right" }, target: stool, start: "crossed" },
    ]);

    const stanceSupport = Base.support({
      stances: [
        {
          contacts: [
            { part: "leftFoot", kind: "bear", target: { kind: "point", at: { x: 0.1, y: 0, z: 0 }, frame: "world" } },
            { part: "rightFoot", kind: "bear", target: { kind: "point", at: { x: -0.1, y: 0, z: 0 }, frame: "world" } },
          ],
          duration: 0.5,
        },
      ],
      ends: { kind: "standing" },
    });
    assert.equal(stanceSupport.type, "stanceSupport");
    admit(stanceSupport, [{ name: "hold", length: 0.5, fixed: true }]);

    const feet = [{ effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } }] as const;
    const hop = Base.supportOnClock<"up" | "down" | "start" | "end">({
      stances: [{ time: "start", contacts: feet }, { time: "up", contacts: [] }, { time: "down", contacts: feet }],
      flights: [{ start: "up", end: "down" }],
      keys: [{ time: "up", posture: "entered", stop: false }, { time: "down", posture: "entered", stop: false }],
      balance: "free",
      ends: "standing",
    });
    assert.equal(hop.type, "support");
    assert.deepEqual(hop.props.stances!.map(({ time }) => time), ["start", "up", "down"]);
    admit(hop, [{ name: "up", length: 0.3, fixed: true }, { name: "down", length: 0.3, fixed: true }]);
  });

  test("movement, apparatus, climbing, rolling and swimming base builders declare valid operations", () => {
    const hold = [{ name: "hold", length: 1, fixed: true }] as const;
    const scoot = Base.scoot<"hold" | "start" | "end">({
      side: "left",
      by: 0.2,
      times: { seatOff: "start", seatContact: "end" },
    });
    assert.equal(Base.measureScoot(scoot).type, "operation");
    admit(scoot, hold);

    admit(Base.brace<"hold">({ time: "hold", kind: "push" }), hold);
    admit(Base.lower<"hold" | "start" | "end">({
      hand: "right",
      goal: world({ x: 0, y: 0.4, z: 0.3 }),
      strategy: "squat",
      times: { start: "start", deepest: "hold", end: "end" },
    }), hold);
    admit(Base.fly<"hold" | "start" | "end">({
      route: [{ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 2 }],
      start: "start",
      end: "end",
    }), hold);
    admit(Base.nestle<"hold" | "start" | "end">({
      partner: "b",
      region: "sternum",
      partnerRegion: "sternum",
      start: "start",
      end: "end",
    }), hold);
    admit(Base.settle<"hold" | "start" | "end">({
      frame: world({ x: 0, y: 0, z: 0 }),
      posture: { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} },
      start: "start",
      end: "end",
    }), hold);
    admit(Base.ride<"hold" | "start" | "end">({
      site: { type: "site", entity: "deck", site: "stand" },
      posture: "stand",
    }), hold);
    admit(Base.hang<"hold" | "start" | "end">({
      stances: [{
        time: "hold",
        holds: [
          { effector: { type: "hand", side: "left" }, kind: "grip", target: { type: "site", entity: "bar", site: "left" } },
          { effector: { type: "hand", side: "right" }, kind: "grip", target: { type: "site", entity: "bar", site: "right" } },
        ],
      }],
    }), hold);

    const rope = Base.prepareRopeTraverse({ kind: "traverse", rope: "rope", line: "line", along: 1, style: "monkey" });
    assert.equal(rope.operation.type, "climb");
    assert.equal(Base.measureClimb(rope.operation).type, "operation");
    admit(rope.operation, rope.clock.phases);

    const translation = Base.ropeTranslation({
      frame: { position: { x: 0, y: 3, z: 0 }, rotation: IDENTITY },
      velocity: { x: 1, y: 0, z: 0 },
    });
    assert.equal(translation.type, "entity");

    admit(Base.lieDown<"hold" | "start">({ start: "start", route: [{ posture: "supine", time: "hold" }] }), hold);
    admit(Base.lieOn<"hold" | "start" | "end">({
      prop: "bed",
      surface: "mattress",
      edge: "edge",
      position: "supine",
      start: "start",
      times: ["hold"],
    }), hold);
    admit(Base.roll<"tucked" | "rolled" | "risen" | "start">({
      direction: "forward",
      start: "start",
      tucked: "tucked",
      rolled: "rolled",
      risen: "risen",
      tuck: { both: { hip: 120, knee: 120 } },
    }), [
      { name: "tucked", length: 0.3, fixed: true },
      { name: "rolled", length: 0.4, fixed: true },
      { name: "risen", length: 0.3, fixed: true },
    ]);

    const logRoll = Base.prepareLogRoll({ type: "halfTurns", toward: "left", halfTurns: 2, seconds: 2 });
    assert.equal(logRoll.operation.type, "tumble");
    admit(logRoll.operation, logRoll.clock.phases);

    const crab = Base.prepareCrabWalk({ to: { x: 0, y: 0, z: 1 }, lead: "feet", backbend: false,
      height: 0.22, count: 3, lift: 0.04, lower: 1, cycle: 1.2 });
    assert.equal(crab.operation.type, "crawl");
    admit(crab.operation, crab.clock.phases);

    admit(Base.crawlDown<"hold" | "start" | "end">({
      start: "start",
      palms: "hold",
      end: "end",
      posture: "quadruped",
    }), hold);
    admit(Base.slide<"hold" | "start" | "end">({
      part: "soles",
      plane: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      friction: 0.2,
      start: "start",
      end: "end",
    }), hold);
    admit(Base.coast<"hold" | "start" | "end">({}), hold);

    const swing = Base.prepareSwing({
      holds: [
        { effector: { type: "hand", side: "left" }, kind: "grip", target: { type: "site", entity: "bar", site: "left" } },
        { effector: { type: "hand", side: "right" }, kind: "grip", target: { type: "site", entity: "bar", site: "right" } },
      ],
      amplitude: 30,
    });
    assert.equal(swing.operation.type, "swing");
    assert.deepEqual(Base.measureSwing(swing.operation), {
      type: "operation",
      operation: swing.operation,
      start: "bottom1",
      end: "bottom2",
    });
    admit(swing.operation, swing.clock.phases);

    const swim = Base.swim<"hold" | "start" | "end">({
      stroke: "frontCrawl",
      cycles: 2,
      water: 1.2,
      start: "start",
      end: "end",
    });
    assert.equal(Base.measureSwim(swim).type, "operation");
    admit(swim, hold);
  });
});
