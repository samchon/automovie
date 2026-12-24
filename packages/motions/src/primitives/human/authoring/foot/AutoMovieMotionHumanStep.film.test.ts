import {
  AutoMovieArchetypeDeck,
  AutoMovieArchetypeKerb,
  AutoMovieArchetypeStairs,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actingAt, actingDuring, actingEvent, actingOrder } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePoint } from "../../../../executable/cases/feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { socialActCase } from "../../../../executable/cases/internal/socialActCase";
import { AutoMovieMotionHumanChain as Chain, AutoMovieMotionHumanStep as Step } from "../../../../index";
import { supportedPlay } from "../../../../internal/play/supportedPlay";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const session = motionSession.file();
const location = here();

const BODIES = ["m-average", "f-small"] as const;
const SIDES = ["left", "right"] as const;
type Phases = readonly IAutoMovieMotionHumanPhases.IPhase<string>[];

const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const ROOT: IMotionFeaturePoint = { type: "root" };
const MASS: IMotionFeaturePoint = { type: "mass" };
/** A performer who faces +Z has their left at +X. */
const LEFT = { x: 1, y: 0, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;

const other = (side: AutoMovieHumanSide): AutoMovieHumanSide => (side === "left" ? "right" : "left");
const footOf = (side: AutoMovieHumanSide) => (side === "left" ? "leftFoot" : "rightFoot");
const soleOf = (side: AutoMovieHumanSide): IMotionFeaturePoint => ({ type: "socket", socket: side === "left" ? "soleLeft" : "soleRight" });
const toeOf = (side: AutoMovieHumanSide): IMotionFeaturePoint => ({ type: "socket", socket: side === "left" ? "toeLeft" : "toeRight" });
const heelOf = (side: AutoMovieHumanSide): IMotionFeaturePoint => ({ type: "socket", socket: side === "left" ? "heelLeft" : "heelRight" });
const ballOf = (side: AutoMovieHumanSide): IMotionFeaturePoint => ({ type: "socket", socket: side === "left" ? "ballLeft" : "ballRight" });
const share = (from: string, to: string, part: number): IMotionFeatureCase.IShare =>
  ({ type: "share", from: actingEvent(from), to: actingEvent(to), share: part });

/** A point goes this far along a direction between two events. */
const goes = (
  point: IMotionFeaturePoint, along: IAutoMovieVector3, from: string, to: string, metres: number, slack: number = SITE,
): IMotionFeaturePromise => ({
  type: "travel", point, along, from: actingEvent(from), to: actingEvent(to), minimum: metres - slack, maximum: metres + slack,
});
/** A point stays where it is between two events. */
const rests = (point: IMotionFeaturePoint, from: string, to: string): IMotionFeaturePromise =>
  ({ type: "travel", point, from: actingEvent(from), to: actingEvent(to), maximum: SITE });
/** A foot points this many degrees from ahead, positive to the left, within three. */
const points = (side: AutoMovieHumanSide, degrees: number, event: string): IMotionFeaturePromise => ({
  type: "past", as: "share", point: toeOf(side), of: heelOf(side), during: actingAt(event),
  along: { x: Math.sin(degrees * Math.PI / 180), y: 0, z: Math.cos(degrees * Math.PI / 180) }, minimum: Math.cos(3 * Math.PI / 180),
});

interface IStage extends Partial<Omit<IMotionFeatureCase, "name" | "location" | "composition" | "promises">> {
  /** What the performer does before the step. */
  before?: readonly { base: IAutoMovieMotionHumanOperand<string>; phases: Phases }[];
  /** What others do, each with their subject. */
  others?: readonly { subject: string; play: IAutoMovieMotionHumanPlay }[];
}

const play = (base: IAutoMovieMotionHumanOperand<string>, phases: Phases, name: string = "step"): IAutoMovieMotionHumanPlay =>
  supportedPlay({ name, phases, base, work: [], decisive: "end" });

function stage(
  name: string,
  body: string,
  base: IAutoMovieMotionHumanOperand<string>,
  phases: Phases,
  promises: readonly IMotionFeaturePromise[],
  { before = [], others = [], ...more }: IStage = {},
): IMotionFeatureCase {
  const ready = before.reduce(
    (chain, row, i) => chain.play({ ...play(row.base, row.phases, `before${i}`), id: `before${i}`, location }),
    Chain.subject("a", location),
  );
  return {
    name: `step-film-${name}-${body}`, location, promises,
    performers: [{ subject: "a", body }],
    ...more,
    composition: [
      ...others.map((row) => Chain.subject(row.subject, location).play({ ...row.play, id: "act", location })),
      ready.play({ ...play(base, phases), id: "act", location }),
    ],
  };
}
/** Play a step twice and list every promise it breaks. */
const stepped = (...props: Parameters<typeof stage>): string[] => playHumanOperand.feature(stage(...props), session);

/** The film of a step, for what no promise reads. */
function filmed(...props: Parameters<typeof stage>): IAutoMoviePerformanceReader {
  const prepared = playMotionFeatureCase(session(), stage(...props));
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  return prepared.value;
}
const landings = (film: IAutoMoviePerformanceReader, subject: string = "a") =>
  film.footfalls.filter(({ performer }) => performer === subject);

const world = (x: number, z: number, degrees: number = 0) => socialActCase.world(x, 0, z, degrees);

test("over clears a kerb of each height with either foot first, and refuses to land on it", () => {
  const over = (height: number, lead: AutoMovieHumanSide, advance: number, leadSwing: number) => {
    const operation = Step.over<string>({
      obstacle: "kerb", lead, advance,
      timing: { prepare: 0.6, leadSwing, transfer: 0.6, trailSwing: 0.6, settle: 0.4 },
      times: { leadToeOff: "leadToeOff", leadContact: "leadContact", trailToeOff: "trailToeOff", trailContact: "trailContact" },
    });
    const phases: Phases = [
      { name: "ready", length: Step.measureOver(operation, { end: "leadToeOff" }), fixed: true },
      { name: "leadToeOff", length: Step.measureOver(operation, { start: "leadToeOff", end: "leadContact" }), fixed: true },
      { name: "leadContact", length: Step.measureOver(operation, { start: "leadContact", end: "trailToeOff" }), fixed: true },
      { name: "trailToeOff", length: Step.measureOver(operation, { start: "trailToeOff", end: "trailContact" }), fixed: true },
      { name: "trailContact", length: Step.measureOver(operation, { start: "trailContact" }), fixed: true },
    ];
    // The front of the kerb faces the performer, and its back lies at 0.405 m less its depth.
    const props = [socialActCase.fixture("kerb", AutoMovieArchetypeKerb.create({ location, kind: "kerb", height }), socialActCase.at(0, 0, 0.405, 180))];
    return { operation, phases, props };
  };
  for (const body of BODIES)
    for (const [height, lead, leadSwing] of [[0.1, "left", 0.5], [0.14, "right", 0.65]] as const) {
      const { operation, phases, props } = over(height, lead, 0.7, leadSwing);
      const trail = other(lead);
      assert.deepEqual(stepped(`over-${height}`, body, operation, phases, [
        actingOrder("leadToeOff", "leadContact", "trailToeOff", "trailContact"),
        { type: "last", from: actingEvent("leadToeOff"), to: actingEvent("leadContact"), minimum: leadSwing - 1e-6, maximum: leadSwing + 1e-6 },
        goes(soleOf(lead), AHEAD, "start", "leadContact", 0.7), rests(soleOf(lead), "leadContact", "end"),
        rests(soleOf(trail), "start", "trailToeOff"), goes(soleOf(trail), AHEAD, "start", "trailContact", 0.7),
        // Over the kerb each foot clears the top by a tenth of a metre (Patla and Rietdyk 1993).
        ...([[lead, "lead"], [trail, "trail"]] as const).map(([side, swing]): IMotionFeaturePromise => ({
          type: "height", bones: [footOf(side)], minimum: height + 0.1 - SITE,
          during: { type: "at", instants: [share(`${swing}ToeOff`, `${swing}Contact`, 0.5)] },
        })),
        { type: "end", base: "standing" },
      ], { props }), [], `${body}, ${height} m, ${lead} first`);
    }
  const short = over(0.1, "left", 0.3, 0.5);
  assert.deepEqual(stepped("over-short", "m-average", short.operation, short.phases,
    [{ type: "refuse", axis: "obstacle", value: "kerb" }], { props: short.props }), []);
});

test("cross goes in front of the standing foot too, and not farther than the leg reaches", () => {
  const phases: Phases = [{ name: "ready", length: 1 }, { name: "leave", length: 0.7 }, { name: "land", length: 0.4 }];
  const crossing = (side: AutoMovieHumanSide, by: number) =>
    Step.cross<string>({ side, by, behind: -0.8, lift: 0.015, start: "start", leave: "leave", time: "land" });
  for (const body of BODIES)
    for (const side of SIDES)
      assert.deepEqual(stepped(`cross-front-${side}`, body, crossing(side, 0.06), phases, [
        {
          type: "past", point: soleOf(side), of: soleOf(other(side)), along: { x: side === "left" ? -1 : 1, y: 0, z: 0 },
          during: actingDuring("land", "end"), minimum: 0.06 - SITE, maximum: 0.06 + SITE,
        },
        {
          type: "past", point: soleOf(side), of: soleOf(other(side)), along: AHEAD, per: { measures: ["footLength"] },
          during: actingDuring("land", "end"), minimum: 0.78, maximum: 0.82,
        },
        rests(soleOf(other(side)), "start", "end"),
      ]), [], `${body}, ${side}`);
  const far = playMotionFeatureCase(session(), stage("cross-far", "m-average", crossing("left", 1.8), phases, []));
  assert.equal(far.success, false, "a foot lands 1.8 m to the side of the standing one");
});

test("prepareWalk keeps the width, the limp and the unevenness it is told", () => {
  const walk = (style: Partial<Step.IWalk>) => Step.prepareWalk({ to: { x: 0, y: 0, z: 6 }, ...style });
  /** Seconds from each landing to the next, with the foot that landed, without the first and the last steps. */
  const steps = (body: string, style: Partial<Step.IWalk>): readonly (readonly [foot: string, seconds: number])[] => {
    const { operation, clock } = walk(style);
    const rows = landings(filmed("walk-style", body, operation, clock.phases, []));
    return rows.slice(2, -3).map(({ foot, filmSecond }, i) => [foot, rows[i + 3]!.filmSecond - filmSecond]);
  };
  const mean = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length;
  const spread = (rows: ReturnType<typeof steps>): number => {
    const seconds = rows.map((row) => row[1]);
    return Math.max(...seconds) - Math.min(...seconds);
  };
  for (const body of BODIES) {
    const wide = walk({ width: 0.25 });
    assert.deepEqual(stepped("walk-wide", body, wide.operation, wide.clock.phases, [
      {
        type: "past", point: soleOf("left"), of: soleOf("right"), along: LEFT, per: { measures: ["hipHeight"] },
        during: { type: "between", from: share("start", "end", 0.4), to: share("start", "end", 0.6) }, minimum: 0.23, maximum: 0.27,
      },
      goes(ROOT, AHEAD, "start", "end", 6, 0.05),
    ]), [], body);
    for (const side of SIDES) {
      const rows = steps(body, { limp: { side, share: 0.15 }, unevenness: 0 });
      const on = (foot: AutoMovieHumanSide): number => mean(rows.flatMap(([landed, seconds]) => landed === footOf(foot) ? [seconds] : []));
      // The step that stands on the spared leg is cut by the share, and the other one is drawn out by it.
      const ratio: number = on(side) / on(other(side));
      assert.ok(Math.abs(ratio - 0.85 / 1.15) <= 0.02, `${body}: the ${side} leg bears ${ratio} of the time of the other one`);
    }
    const [even, natural, unsteady] = [0, 1, 3].map((unevenness) => spread(steps(body, { unevenness })));
    assert.ok(even! <= 1e-6 && natural! > even! && unsteady! > natural!, `${body}: steps differ by ${even}, ${natural} and ${unsteady} s`);
  }
});

test("approach stops on the side it is told of a person, facing them", () => {
  // The other person faces -Z, so their front looks at the performer and their left is -X.
  const ways = { front: { x: 0, y: 0, z: -1 }, behind: AHEAD, left: { x: -1, y: 0, z: 0 }, right: LEFT } as const;
  const sternum = (subject: string): IMotionFeaturePoint => ({ type: "region", subject, region: "sternum" });
  for (const body of BODIES)
    for (const from of ["front", "left", "right", "behind"] as const) {
      const { operation, clock } = Step.approach({ target: { kind: "person", subject: "b", region: "sternum" }, at: 0.9, from });
      assert.deepEqual(stepped(`approach-${from}`, body, operation, clock.phases, [
        { type: "apart", on: "floor", a: sternum("a"), b: sternum("b"), during: actingAt("end"), minimum: 0.85, maximum: 0.95 },
        { type: "past", point: sternum("a"), of: sternum("b"), along: ways[from], during: actingAt("end"), minimum: 0.85 },
        // The chest looks back along the side it stopped on.
        { type: "faces", point: sternum("a"), toward: { x: -ways[from].x, y: 0, z: -ways[from].z }, during: actingAt("end"), maximum: 25 },
        { type: "end", base: "standing" },
      ], { performers: [{ subject: "a", body }, { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 3 }, yaw: 180 }] }), [], `${body}, ${from}`);
    }
});

test("approach follows a person who walks away, and goes round one who stands in the way", () => {
  const sternum = (subject: string): IMotionFeaturePoint => ({ type: "region", subject, region: "sternum" });
  const away = Step.prepareWalk({ to: { x: 1.5, y: 0, z: 5 } });
  for (const body of BODIES) {
    for (const track of [true, "pace"] as const) {
      const { operation, clock } = Step.approach({ target: { kind: "person", subject: "b", region: "upperBack" }, at: 0.8, from: "behind", track });
      assert.deepEqual(stepped(`approach-moving-${track}`, body, operation, clock.phases, [
        { type: "apart", on: "floor", a: sternum("a"), b: { type: "region", subject: "b", region: "upperBack" }, during: actingAt("end"), minimum: 0.75, maximum: 0.85 },
        // The follower stops after the one they follow.
        { type: "last", from: { type: "event", subject: "b", event: "end" }, to: actingEvent("end"), minimum: 0 },
      ], {
        performers: [{ subject: "a", body }, { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 2 } }],
        others: [{ subject: "b", play: play(away.operation, away.clock.phases, "leave") }],
      }), [], `${body}, ${track}`);
    }
    const { operation, clock } = Step.approach({ target: { kind: "point", at: { x: 0, y: 0.9, z: 5 }, frame: "world" }, at: 0.6, avoid: ["c"] });
    assert.deepEqual(stepped("approach-round", body, operation, clock.phases, [
      { type: "apart", on: "floor", a: ROOT, b: { type: "root", subject: "c" }, during: actingDuring("start", "end"), minimum: 0.5 },
      { type: "apart", on: "floor", a: sternum("a"), b: { type: "world", point: { x: 0, y: 0.9, z: 5 } }, during: actingAt("end"), minimum: 0.55, maximum: 0.65 },
    ], { performers: [{ subject: "a", body }, { subject: "c", body: "m-average", at: { x: 0, y: 0, z: 2.5 }, yaw: 90 }] }), [], body);
  }
  const back = Step.approach({ target: { kind: "point", at: { x: 0, y: 0.9, z: 2 }, frame: "world" }, at: -0.5 });
  assert.equal(playMotionFeatureCase(session(), stage("approach-into", "m-average", back.operation, back.clock.phases, [])).success, false);
});

test("lunge stays down until it is told to recover, and goes nowhere without a travel", () => {
  const phases: Phases = [
    { name: "go", length: 0.6 }, { name: "landed", length: 0.5 }, { name: "leaves", length: 0.6 }, { name: "home", length: 0.4 },
  ];
  for (const body of BODIES)
    for (const side of SIDES) {
      const operation = Step.lunge<string>({ side, travel: 0.35, start: "start", time: "landed", recover: "leaves", back: "home" });
      assert.deepEqual(stepped(`lunge-late-${side}`, body, operation, phases, [
        goes(soleOf(side), AHEAD, "start", "landed", 0.35), rests(soleOf(side), "landed", "leaves"),
        goes(soleOf(side), AHEAD, "start", "home", 0), rests(soleOf(other(side)), "start", "end"),
      ]), [], `${body}, ${side}`);
    }
  assert.deepEqual(stepped("lunge-nowhere", "m-average", Step.lunge<string>({ side: "left", travel: 0, start: "start", time: "landed" }),
    phases, [{ type: "refuse", axis: "travel", value: 0 }]), []);
});

/** One step of a stance: the first foot, then the other. */
const PAIR: Phases = [{ name: "lead", length: 0.5 }, { name: "landed", length: 0.5 }, { name: "closed", length: 0.4 }];
const FOLLOW = { type: "step", start: "landed", end: "closed" } as const;

test("shuffle repeats, slides and measures its step by the body", () => {
  for (const body of BODIES) {
    const repeated = Step.shuffle<string>({ travel: { x: 0.2, y: 0, z: 0 }, start: "start", end: "landed", follow: FOLLOW, count: 3 });
    assert.deepEqual(stepped("shuffle-three", body, repeated, [...PAIR.slice(0, 2), { name: "closed", length: 2.4 }], [
      actingOrder("step1", "step2", "step3"),
      ...SIDES.flatMap((side) => (["step1", "step2", "step3"] as const).map((event, i) => goes(soleOf(side), LEFT, "start", event, 0.2 * (i + 1)))),
      { type: "past", point: soleOf("left"), of: soleOf("right"), along: LEFT, during: actingDuring("start", "end"), minimum: 0.05 },
    ]), [], body);

    // A dragged step keeps both soles on the floor, and a tenth of the stature is another way for each body.
    const slid = Step.shuffle<string>({
      travel: { type: "stance", direction: "right", length: { stature: 0.1 } }, slide: true, start: "start", end: "landed",
      follow: { ...FOLLOW, type: "drag" },
    });
    assert.deepEqual(stepped("shuffle-slid", body, slid, PAIR, SIDES.flatMap((side): IMotionFeaturePromise[] => [
      {
        type: "travel", point: soleOf(side), along: { x: -1, y: 0, z: 0 }, from: actingEvent("start"), to: actingEvent("closed"),
        per: { measures: ["stature"] }, minimum: 0.095, maximum: 0.105,
      },
      { type: "height", bones: [footOf(side)], during: actingDuring("start", "closed"), maximum: 0.01 },
    ])), [], body);
  }
  assert.deepEqual(stepped("shuffle-nowhere", "m-average",
    Step.shuffle<string>({ travel: { x: 0, y: 0, z: 0 }, start: "start", end: "landed" }), PAIR, [{ type: "refuse", axis: "travel" }]), []);
});

test("shuffle turns the stance, pivots about one foot and changes the lead", () => {
  const still = { x: 0, y: 0, z: 0 };
  for (const body of BODIES) {
    for (const turn of [30, -30])
      assert.deepEqual(stepped(`shuffle-turn-${turn}`, body,
        Step.shuffle<string>({ travel: still, start: "start", end: "landed", follow: FOLLOW, turn }), PAIR,
        SIDES.map((side) => points(side, turn, "end"))), [], `${body}, ${turn} degrees`);

    for (const pivot of SIDES)
      assert.deepEqual(stepped(`shuffle-pivot-${pivot}`, body,
        Step.shuffle<string>({ travel: still, start: "start", end: "landed", follow: FOLLOW, turn: 40, pivot }), PAIR, [
          rests(ballOf(pivot), "start", "end"), points("left", 40, "end"), points("right", 40, "end"),
        ]), [], `${body}, about the ${pivot} foot`);

    // With the left foot 0.3 m ahead, a change of lead puts the right one there.
    const staggered = {
      base: Step.lunge<string>({ side: "left", travel: 0.3, start: "start", time: "landed" }),
      phases: [{ name: "go", length: 0.6 }, { name: "landed", length: 0.4 }],
    };
    assert.deepEqual(stepped("shuffle-lead", body,
      Step.shuffle<string>({ travel: still, start: "start", end: "landed", follow: FOLLOW, lead: "right" }), PAIR, [
        { type: "past", point: soleOf("left"), of: soleOf("right"), along: AHEAD, during: actingAt("start"), minimum: 0.3 - SITE, maximum: 0.3 + SITE },
        { type: "past", point: soleOf("right"), of: soleOf("left"), along: AHEAD, during: actingAt("end"), minimum: 0.3 - SITE, maximum: 0.3 + SITE },
        { type: "past", point: soleOf("left"), of: soleOf("right"), along: LEFT, during: actingAt("end"), minimum: 0.05 },
      ], { before: [staggered] }), [], body);
  }
});

test("capture stays on its feet under a small push, steps after a large one and falls to a blow", () => {
  const phases: Phases = [{ name: "wait", length: 0.3 }, { name: "disturbed", length: 2.5 }];
  const pushed = (impulse: IAutoMovieVector3) => Step.capture<string>({ impulse, time: "disturbed", end: "end" });
  for (const body of BODIES)
    for (const way of [AHEAD, LEFT]) {
      const newtonSeconds = (size: number): IAutoMovieVector3 => ({ x: way.x * size, y: 0, z: way.z * size });
      assert.deepEqual(stepped(`capture-small-${way.x}`, body, pushed(newtonSeconds(5)), phases, [
        ...SIDES.map((side) => rests(soleOf(side), "start", "end")),
        // The body gives way before it comes to rest again.
        { type: "travel", point: MASS, along: way, from: actingEvent("disturbed"), to: { type: "after", of: actingEvent("disturbed"), seconds: 0.2 }, minimum: 0.002 },
        { type: "end", base: "standing" },
      ]), [], `${body}, 5 N s`);
      assert.deepEqual(stepped(`capture-large-${way.x}`, body, pushed(newtonSeconds(45)), phases, [
        actingOrder("disturbed", "caught"),
        { type: "travel", point: MASS, along: way, from: actingEvent("disturbed"), to: actingEvent("end"), minimum: 0.1 },
        { type: "end", base: "standing" },
      ]), [], `${body}, 45 N s`);
    }
  assert.equal(playMotionFeatureCase(session(), stage("capture-blow", "m-average", pushed({ x: 0, y: 0, z: 2000 }), phases, [])).success, false);
});

/** A flight of four treads. */
const FLIGHT = { count: 4, riser: 0.17, tread: 0.28, steps: { period: 0.7, swing: 0.45, settle: 0.4, clearance: 0.03, edge: 0.02 } } as const;
const climbed = (operation: ReturnType<typeof Step.climb<string>>): Phases => [
  { name: "steps", length: Step.climbing(operation, { end: "arrived" }), fixed: true },
  { name: "arrived", length: Step.climbing(operation, { start: "arrived" }), fixed: true },
];

test("climb goes down, or brings both feet onto each tread, in the time its steps take", () => {
  for (const body of BODIES)
    for (const direction of ["up", "down"] as const)
      for (const [pattern, count] of [["stepOverStep", 3], ["stepByStep", 4], ["stepByStep", 2]] as const) {
        const operation = Step.climb<string>({ ...FLIGHT, count, direction, pattern, lead: "right", end: "arrived" });
        const height: number = count * FLIGHT.riser * (direction === "up" ? 1 : -1);
        const steps: number = pattern === "stepByStep" ? 2 * count : count + 1;
        assert.deepEqual(stepped(`climb-${direction}-${pattern}-${count}`, body, operation, climbed(operation), [
          ...SIDES.map((side): IMotionFeaturePromise => ({
            type: "travel", measure: "height", point: soleOf(side), from: actingEvent("start"), to: actingEvent("end"),
            minimum: height - SITE, maximum: height + SITE,
          })),
          { type: "last", from: actingEvent("start"), to: actingEvent("arrived"), minimum: steps * 0.7 - 1e-6, maximum: steps * 0.7 + 1e-6 },
          { type: "last", from: actingEvent("arrived"), to: actingEvent("end"), minimum: 0.4 - 1e-6, maximum: 0.4 + 1e-6 },
          { type: "end", base: "standing" },
        ]), [], `${body}, ${direction}, ${pattern}, ${count}`);
      }
  const none = Step.climb<string>({ ...FLIGHT, count: 0, direction: "up", end: "arrived" });
  assert.equal(playMotionFeatureCase(session(), stage("climb-none", "m-average", none, climbed(none), [])).success, false);
});

test("climb leads a hand along the rail of the stairs it is on", () => {
  const stairs = AutoMovieArchetypeStairs.create({
    location, id: "stairs", steps: FLIGHT.count, tread: FLIGHT.tread, riser: FLIGHT.riser, mass: 40, rail: "both", occupancy: "under50",
  }, 1);
  for (const body of BODIES)
    for (const hand of SIDES) {
      const operation = Step.climb<string>({
        ...FLIGHT, direction: "up", start: 0.05, on: "stairs", rail: { hand, point: `${hand}Rail` }, end: "arrived",
      });
      assert.deepEqual(stepped(`climb-rail-${hand}`, body, operation, climbed(operation), [
        {
          type: "contact", part: hand === "left" ? "leftHand" : "rightHand", with: "stairs", open: true,
          during: { type: "between", from: share("start", "arrived", 0.2), to: share("start", "arrived", 0.8) },
        },
        ...SIDES.map((side): IMotionFeaturePromise => ({ type: "contact", part: footOf(side), with: "stairs", open: true, during: actingDuring("arrived", "end") })),
        { type: "contact", part: hand === "left" ? "leftHand" : "rightHand", with: "stairs", open: false, during: actingAt("end") },
      ], {
        // The first nosing lies 0.05 m before the toes of whoever stands there.
        fitted: ({ footLength, heel }) => ({ props: [socialActCase.fixture("stairs", stairs, socialActCase.at(0, 0, footLength - heel + 0.05))] }),
      }), [], `${body}, ${hand}`);
    }
});

test("follow walks beside a partner in step with them, and stands when they stand", () => {
  const walk: Phases = [{ name: "walk", length: 4, fixed: true }, { name: "stood", length: 0.5, fixed: true }];
  const lead = play(Step.toward<string>({ target: world(0.75, 3), start: "start", end: "stood" }), walk, "leading");
  const operation = Step.follow<string>({ partner: "b", anchor: "act", start: "start", end: "stood" });
  for (const body of BODIES) {
    const props: Parameters<typeof stage> = ["follow", body, operation, walk, [
      { type: "past", point: { type: "root", subject: "b" }, of: ROOT, along: LEFT, during: actingDuring("start", "end"), minimum: 0.7, maximum: 0.8 },
      { type: "past", point: { type: "root", subject: "b" }, of: ROOT, along: AHEAD, during: actingDuring("start", "end"), minimum: -0.05, maximum: 0.05 },
      goes(ROOT, AHEAD, "start", "end", 3, 0.05),
      { type: "end", base: "standing" },
    ], {
      performers: [{ subject: "a", body }, { subject: "b", body: "m-average", at: { x: 0.75, y: 0, z: 0 } }],
      others: [{ subject: "b", play: lead }],
    }];
    assert.deepEqual(stepped(...props), [], body);
    const film = filmed(...props);
    const [own, theirs] = ["a", "b"].map((subject) => landings(film, subject).map(({ filmSecond }) => filmSecond));
    assert.ok(own!.length > 0 && own!.length === theirs!.length, `${own!.length} steps beside ${theirs!.length}`);
    own!.forEach((time, i) => assert.ok(Math.abs(time - theirs![i]!) <= 1 / 24, `step ${i + 1} lands at ${time} s and theirs at ${theirs![i]} s`));
  }
});

/** Whether each foot bears at this second of a film. */
const bearing = (film: IAutoMoviePerformanceReader, time: number): readonly boolean[] => SIDES.map((side) =>
  film.contacts.some(({ performer, part, start, end }) => performer === "a" && part === footOf(side) && start <= time && time <= end));

test("locomote goes in the mode it is told", () => {
  const window: Phases = [{ name: "go", length: 3, fixed: true }, { name: "there", length: 0.5, fixed: true }];
  const going = (body: string, mode: Parameters<typeof Step.locomote>[0]["mode"], to: IAutoMovieVector3, promises: readonly IMotionFeaturePromise[],
    more: Partial<Parameters<typeof Step.locomote<string>>[0]> = {}): Parameters<typeof stage> =>
    [`go-${mode}`, body, Step.locomote<string>({ mode, path: [to], start: "start", end: "there", ...more }), window, [
      goes(ROOT, AHEAD, "start", "end", to.z, 0.05), goes(ROOT, LEFT, "start", "end", to.x, 0.05), ...promises,
    ]];
  const during: IMotionFeatureCase.IBetween = { type: "between", from: share("start", "there", 0.3), to: share("start", "there", 0.7) };
  const ahead: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
  /** At how many of a hundred seconds in the middle neither foot bears, one does, or both do. */
  const supports = (film: IAutoMoviePerformanceReader): readonly number[] => {
    const counts = [0, 0, 0];
    for (let i = 0; i < 100; ++i) ++counts[bearing(film, 0.9 + 1.2 * i / 100).filter(Boolean).length]!;
    return counts;
  };
  for (const body of BODIES) {
    const film = (...props: Parameters<typeof stage>): IAutoMoviePerformanceReader => {
      assert.deepEqual(stepped(...props), [], `${body}, ${props[0]}`);
      return filmed(...props);
    };
    const [flown, , doubled] = supports(film(...going(body, "walk", ahead, [])));
    assert.ok(flown === 0 && doubled! > 0, "a walk leaves the ground");
    const run = supports(film(...going(body, "run", { x: 0, y: 0, z: 7 }, [])));
    assert.ok(run[0]! > 0 && run[2] === 0, "a run has both feet on the ground");
    film(...going(body, "backpedal", { x: 0, y: 0, z: -2 }, SIDES.map((side): IMotionFeaturePromise =>
      ({ type: "past", point: toeOf(side), of: heelOf(side), along: AHEAD, during: actingDuring("start", "end"), minimum: 0.1 }))));
    film(...going(body, "shuffle", { x: 1.5, y: 0, z: 0 }, [
      { type: "past", point: soleOf("left"), of: soleOf("right"), along: LEFT, during: actingDuring("start", "end"), minimum: 0.02 },
      points("left", 0, "there"), points("right", 0, "there"),
    ]));
    film(...going(body, "crouch", { x: 0, y: 0, z: 2 }, (["leftLowerLeg", "rightLowerLeg"] as const).map((bone): IMotionFeaturePromise =>
      ({ type: "bend", bone, axis: "flexion", during, minimum: 25 }))));
    film(...going(body, "gallop", ahead, [
      { type: "past", point: soleOf("right"), of: soleOf("left"), along: AHEAD, during, minimum: 0 },
    ], { lead: "right" }));
    for (const lead of SIDES) {
      const hops = landings(film(...going(body, "hop", { x: 0, y: 0, z: 1.5 }, [
        { type: "contact", part: footOf(other(lead)), open: false, during },
      ], { lead }))).filter(({ filmSecond }) => filmSecond > 0.6 && filmSecond < 2.4);
      assert.ok(hops.length > 1 && hops.every(({ foot }) => foot === footOf(lead)), `${hops.length} hops on the ${lead} foot`);
    }
    // A skip lands twice on each foot in turn.
    const skipped = landings(film(...going(body, "skip", ahead, []))).slice(2, -2).map(({ foot }) => foot);
    const changes: number = skipped.slice(1).filter((foot, i) => foot !== skipped[i]).length;
    assert.ok(skipped.length >= 4 && Math.abs(2 * changes - skipped.length) <= 1, skipped.join(" "));
  }
});

test("locomote takes its path round a corner, and prepareLocomote more time through water", () => {
  const corner: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };
  for (const body of BODIES) {
    const round = Step.prepareLocomote({ mode: "walk", path: [corner, { x: 2, y: 0, z: 2 }] });
    assert.deepEqual(stepped("corner", body, round.operation, round.clock.phases, [
      goes(ROOT, AHEAD, "start", "end", 2, 0.05), goes(ROOT, LEFT, "start", "end", 2, 0.05),
      // At half time it is at the corner and has not cut across.
      { type: "apart", on: "floor", a: ROOT, b: { type: "world", point: corner }, during: { type: "at", instants: [share("start", "end", 0.5)] }, maximum: 0.4 },
      points("left", 90, "end"), points("right", 90, "end"),
    ]), [], body);
    const seconds = [undefined, 0.3, 0.6].map((depth) => {
      const { operation, clock } = Step.prepareLocomote({
        mode: "walk", path: [{ x: 0, y: 0, z: 3 }], ...(depth === undefined ? {} : { medium: [{ type: "water" as const, depth }] }),
      });
      return filmed(`water-${depth ?? 0}`, body, operation, clock.phases, []).interval.end;
    });
    assert.ok(seconds[0]! < seconds[1]! && seconds[1]! < seconds[2]!, `${body}: ${seconds.join(", ")} s`);

    const inPlace = Step.prepareLocomote({ mode: "walk", cycles: 3 });
    const props: Parameters<typeof stage> = ["in-place", body, inPlace.operation, inPlace.clock.phases, [goes(ROOT, AHEAD, "start", "end", 0, 0.05)]];
    assert.deepEqual(stepped(...props), [], body);
    assert.equal(landings(filmed(...props)).length, 6, "three cycles are three steps of each foot");
  }
});

test("measureLocomote lasts from one event of a walk to another", () => {
  for (const body of BODIES)
    for (const metres of [1.5, 3]) {
      const operation = Step.locomote<string>({ mode: "walk", path: [{ x: 0, y: 0, z: metres }], start: "start", end: "end" });
      const film = filmed(`measured-${metres}`, body, operation, [
        { name: "steps", length: Step.measureLocomote(operation, { end: "lastFootfall" }), fixed: true },
        { name: "closing", length: Step.measureLocomote(operation, { start: "lastFootfall" }), fixed: true },
      ], []);
      const closing = film.actions[0]!.instants.find(({ name }) => name === "closing")!.filmSecond;
      assert.ok(Math.abs(landings(film).at(-1)!.filmSecond - closing) <= 1e-6, `${body}: the last step lands beside ${closing} s`);
      assert.ok(closing < film.interval.end, "nothing follows the last step");
    }
});

test("toward arrives at a frame beside the way and turns with it, in the window it is given", () => {
  for (const body of BODIES)
    for (const [x, z, degrees] of [[0.8, 1.5, 60], [-1, 1, -90]] as const)
      assert.deepEqual(stepped(`toward-${degrees}`, body, Step.toward<string>({ target: world(x, z, degrees), start: "start", end: "there" }), [
        { name: "go", length: 4, fixed: true }, { name: "there", length: 0.4, fixed: true },
      ], [
        goes(ROOT, LEFT, "start", "there", x, 0.05), goes(ROOT, AHEAD, "start", "there", z, 0.05), rests(ROOT, "there", "end"),
        points("left", degrees, "end"), points("right", degrees, "end"), { type: "end", base: "standing" },
      ]), [], `${body}, ${degrees} degrees`);
  const slope = { type: "world", transform: {
    position: { x: 0, y: 0, z: 1.5 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(20),
  } } as const;
  assert.equal(playMotionFeatureCase(session(), stage("toward-tilted", "m-average",
    Step.toward<string>({ target: slope, start: "start", end: "end" }), [{ name: "go", length: 3, fixed: true }], [])).success, false);
});

test("slip is refused where the friction holds the body", () => {
  const plane = { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(12) };
  // The tangent of twelve degrees is 0.21.
  assert.deepEqual(stepped("slip-held", "m-average", Step.slip<string>({ plane, friction: 0.4, start: "start", end: "end" }),
    [{ name: "slide", length: 1 }], [{ type: "refuse", axis: "friction", value: 0.4 }]), []);
});

test("board puts both feet on a deck that goes on moving, and stands there", () => {
  const LENGTH = 2;
  const model = AutoMovieArchetypeDeck.create({ location, id: "deck", length: LENGTH, beam: 1.6, plate: 0.02 }, 1);
  const reference = { type: "reference", target: "model", id: model.id, location } as const;
  // The near edge begins 0.22 m ahead of the heels' middle and goes away along +Z.
  const start: number = LENGTH / 2 + 0.22;
  const rig = (speed: number): IAutoMovieMotionPerformance.IPerformer => ({
    id: "deck", location, source: { type: "spawn", subject: reference, frame: socialActCase.at(0, 0, start) },
    actions: [{
      id: "sails", location,
      program: {
        type: "program", id: "sail", location, parameters: [{ type: "movement", name: "path" }],
        commands: [{ type: "solve", id: "pose", location, law: { type: "movement", movement: "path" } }], outputs: ["pose"],
      },
      bindings: [{ type: "movement", name: "path", value: { type: "entity", model: reference, course: { type: "trajectory", trajectory: {
        start: { x: 0, z: start, heading: 0 }, legs: [{ kind: "straight", length: speed * 4 }],
        time: 0, startSpeed: speed, acceleration: 1, cruise: speed, endSpeed: speed,
      } } } }],
    }],
  });
  const onto = (x: number) => ({ type: "offset", of: socialActCase.siteOf("deck", "deck"), transform: socialActCase.at(x, 0, -LENGTH / 2 + 0.25) } as const);
  const deck: IMotionFeaturePoint = { type: "site", prop: "deck", site: "deck" };
  for (const body of BODIES)
    for (const [lead, speed] of [["left", 0.15], ["right", 0.1]] as const) {
      const operation = Step.board<string>({ lead, start: "leave", time: "lead", leave: "trail", end: "boarded", onto: { left: onto(0.09), right: onto(-0.09) } });
      assert.deepEqual(stepped(`board-${lead}`, body, operation, [
        { name: "ready", length: 0.6 }, { name: "leave", length: 0.6 }, { name: "lead", length: 0.4 }, { name: "trail", length: 0.6 },
        { name: "boarded", length: 0.6 },
      ], [
        rests(soleOf(other(lead)), "start", "trail"),
        // On the deck each sole is carried along by it and does not slip.
        { type: "stays", point: soleOf(lead), on: deck, during: actingDuring("lead", "end"), within: SITE },
        { type: "stays", point: soleOf(other(lead)), on: deck, during: actingDuring("boarded", "end"), within: SITE },
        ...SIDES.map((side): IMotionFeaturePromise => ({ type: "contact", part: footOf(side), with: "deck", open: true, during: actingDuring("boarded", "end") })),
        { type: "end", base: "standing" },
      ], {
        placement: { model, site: "deck", rig: rig(speed), place: () => ({ performers: [{ subject: "a", body }] }) },
      }), [], `${body}, ${lead} first at ${speed} m/s`);
    }
});
