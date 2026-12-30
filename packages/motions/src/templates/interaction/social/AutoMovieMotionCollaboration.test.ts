import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { comesLast } from "../../../internal/statement/comesLast";
import { facing } from "../../../internal/statement/facing";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { armBase } from "../../../internal/test/staging/armBase";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeJawedReacher } from "../../../internal/test/staging/placeJawedReacher";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { readClosingGap } from "../../../internal/test/staging/readClosingGap";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { traceActFailure } from "../../../internal/test/staging/traceActFailure";
import { traceContact } from "../../../internal/test/staging/traceContact";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionHandling } from "../handling/AutoMovieMotionHandling";
import { AutoMovieMotionCollaboration } from "./AutoMovieMotionCollaboration";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const MEETS: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.6 };
const tip = (id: string) => onPart(id, "tip");
const both = [placeReacher({ id: "one", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "two", length: 0.5, at: { x: 0, y: 0, z: 1.2 }, facing: 180 })];

function playRelay(props: Parameters<typeof drawActs>[0]) {
  const { played, errors } = drawActs(props);
  const chosen = played.motion.instants.filter(({ statement }) =>
    ["offered", "leaves", "placed0", "placed1", "end"].includes(statement.path.at(-1)!));
  const seconds = [...new Set(chosen.flatMap(({ second }) =>
    second === null || second < 0 || second > played.motion.interval.end ? [] : [second]))];
  const trace = [...new Set([...seconds, 0.8, 1.3, 1.6, 1.8, 2.2, 2.5, 3.1])].map((at) => [at, ...played.motion.bodies.flatMap(({ id, rig }) => {
    if (id === "source" || id === "goal" || id === "finger") return [];
    const part = rig.rig.sites?.some((site) => site.id === "tip") ? "tip" : "middle";
    const sides = (["left", "right"] as const).map((side) => played.frame(id, part, at, side).position);
    const top = part === "middle" ? [played.frame(id, "top", at).position] : [];
    return [[id, ...sides, ...top]];
  })]);
  const detail: string = JSON.stringify({
    errors: errors.map(({ reason }) => reason),
    instants: played.motion.instants.map(({ statement, second }) => [statement.path.join("/"), second]),
    rounds: played.report.rounds,
    missed: played.report.statements.flatMap(({ statement, answers }) => answers.flatMap(({ part, outcome }) =>
      outcome.type === "met" ? [] : [[statement.path.join("/"), part, outcome]])),
    trace,
    spans: played.motion.bodies.filter(({ id }) => ["bucket", "first", "second"].includes(id))
      .map(({ id, placements }) => [id, ...placements.map(({ interval, place }) => [interval, [...played.motion.curves[place]!.times]])]),
  });
  assert.deepEqual(errors, [], detail);
  return { played, detail };
}

// Each lies 0.4 m before the post of its arm and 0.25 m above its shoulder. There the first bar is lifted by
// atan(0.25 / 0.4) + acos(0.472) = 93.9 degrees, of the 100 that its joint has.
const BACK1: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.4 };
const BACK3: IAutoMovieVector3 = { x: 0, y: 0.85, z: 1.7 };

const onTable = (table: string, x: number): IAutoMovieFrameReference => ({ type: "offset", from: onPart(table, "top"), by: { position: { x, y: 0, z: 0 }, rotation: turnedBy("y", 0) } });
const tableAt = (id: string, z: number): ReturnType<typeof placeBox> => placeBox({ id, half: { x: 0.25, y: 0.3, z: 0.08 }, mass: null, at: { x: 0, y: 0.3, z } });

/** The first arm, a bucket on its table and a finger that can close on the bucket from the side. */
const lifters = (): Parameters<typeof drawActs>[0]["bodies"] => [
  placeReacher({ id: "one", length: 0.5, at: { x: 0, y: 0, z: 0 } }),
  tableAt("source", 0.42),
  placeBox({ id: "bucket", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x: 0, y: 0.64, z: 0.42 } }),
  placeReacher({ id: "finger", length: 0.4, at: { x: 0.6, y: 0.04, z: 0.42 }, facing: -90, values: { lift: 40, bend: -50 } }),
];

/** How the first arm takes the bucket up while the finger closes on it. */
const LIFT = {
  support: { a: onTable("source", 0), b: onPart("bucket", "bottom"), clear: 0.03 },
  grip: { a: tip("one"), b: onPart("bucket", "top"), hold: OPEN }, arrives: 0.6, loads: 0.15,
  closes: {
    on: { bodies: ["bucket"] }, depth: 0, opens: [{ coordinate: { body: "finger", of: "bend" }, value: -50 }],
    members: [{ solid: { body: "finger", part: "far" }, by: [{ body: "finger", of: "bend" }], later: 0, spread: 0.5 }],
    parts: null,
  },
} as const satisfies Partial<AutoMovieMotionHandling.IPickUp>;

/** Where the first arm brings the bucket. */
const CARRY: NonNullable<AutoMovieMotionHandling.IPickUp["carry"]> = { end: onPart("bucket", "middle"), target: worldAt({ x: 0, y: 0.85, z: 0.5 }), arrives: 0.4, stance: UNSTATED };

/** One bucket goes from the first arm to the second and on to the third, and the first arm withdraws. */
function playTwoChanges(base: ReturnType<typeof armBase> | null = null): ReturnType<typeof playRelay> {
  const faceOf = (position: IAutoMovieVector3, rotation: ReturnType<typeof turnedBy>): IAutoMovieFrameReference => ({ type: "offset", from: onPart("bucket", "middle"), by: { position, rotation } });
  const meet1: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0.6 };
  const meet2: IAutoMovieVector3 = { x: 0, y: 0.9, z: 1.6 };
  const jaw = { body: "one", of: "jaw" };
  const [, source, cube] = lifters();
  const first = placeJawedReacher({ id: "one", length: 0.5, at: { x: 0, y: 0, z: 0 } });
  return playRelay({
    seconds: 4.5,
    bodies: [
      base ? base.mount(first) : first,
      // It stands beside the line. In the line the second change would lie right behind it, where its turn ends.
      placeReacher({ id: "two", length: 0.5, at: { x: -0.5, y: 0, z: 1.1 }, facing: 90 }),
      placeReacher({ id: "three", length: 0.5, at: { x: 0, y: 0, z: 2.1 }, facing: 180 }),
      source!, tableAt("goal", 1.75), cube!, ...(base ? [base.floor] : []),
    ],
    statements: [AutoMovieMotionCollaboration.bucketBrigadePass({
      id: "relay", from: STAGE_START,
      bearings: base ? [base.bearing] : [{ type: "stays", end: onPart("one"), on: worldAt({ x: 0, y: 0, z: 0 }) }],
      balanced: base?.balanced ?? [],
      items: [{
        lifts: {
          ...LIFT,
          closes: {
            on: { bodies: ["bucket"] }, depth: 0, opens: [{ coordinate: jaw, value: 0.1 }], parts: null,
            members: [{ solid: { body: "one", part: "jaw" }, by: [jaw], later: 0, spread: 0.001 }],
          },
          carry: CARRY,
          stays: 0, pose: UNSTATED,
        },
        passes: [
          {
            offers: { end: onPart("bucket", "middle"), target: worldAt(meet1), arrives: 0.4, stance: UNSTATED }, dwell: 0.15, receives: UNSTATED,
            returns: [{ end: tip("one"), target: worldAt(BACK1), arrives: 0.4, stance: UNSTATED }],
            // Each arm takes the face that looks at it, and the jaw of the first one is on the other side.
            takes: { grip: { a: tip("two"), b: faceOf({ x: -0.04, y: 0, z: 0 }, turnedBy("z", 90)), hold: OPEN }, closes: null, opens: null },
          },
          {
            offers: { end: onPart("bucket", "middle"), target: worldAt(meet2), arrives: 0.5, stance: UNSTATED }, dwell: 0.15, receives: UNSTATED,
            returns: [],
            takes: { grip: { a: tip("three"), b: faceOf({ x: 0, y: 0, z: 0.04 }, turnedBy("x", 90)), hold: OPEN }, closes: null, opens: null },
          },
        ],
        stacks: {
          place: { a: onTable("goal", 0), b: onPart("bucket", "bottom"), clear: 0.03 }, arrives: 0.5, releases: 0.1, opens: null,
          returns: { end: tip("three"), target: worldAt(BACK3), arrives: 0.4, stance: UNSTATED }, stays: null, pose: UNSTATED,
        },
      }],
    })],
  });
}

describe("Work of several bodies", (): void => {
  test("the relay balances the moving first arm over its weighted base through the last return", (): void => {
    const base = armBase("relay");
    const { played } = playTwoChanges(base);
    assertRootBearing(played, "relay", "one", 0);
    base.check(played);
    assertNear(distanceOf(played.frame("bucket", "middle", 4.3).position, { x: 0, y: 0.64, z: 1.75 }), 0, "carried to goal");
  });

  test.each([1.7, 1.8])("the third arm returns as close as its lift permits at z = %d m", (z): void => {
    const target = { ...BACK3, z };
    const { played, errors } = drawActs({
      seconds: 1, bodies: [placeReacher({ id: "three", length: 0.5, at: { x: 0, y: 0, z: 2.1 }, facing: 180 })],
      statements: [AutoMovieMotionReach.bring({
        id: "returns", from: STAGE_START, end: tip("three"), target: worldAt(target), arrives: 1, stance: UNSTATED,
      })],
    });
    const gap = distanceOf(played.frame("three", "tip", 1, "left").position, target);
    if (z === 1.7) {
      assert.deepEqual(errors, []);
      assertNear(gap, 0, "the reachable return");
      return;
    }
    // At full lift the target lies inside the circle of the lower bar. Any smaller lift
    // brings the elbow nearer the target on this branch, leaving a larger gap.
    const lift = AutoMovieGeometryMath.radians(100);
    const dy = 0.25 - 0.5 * AutoMovieGeometryMath.sin(lift);
    const dz = 2.1 - z - 0.5 * AutoMovieGeometryMath.cos(lift);
    const short = 0.5 - Math.sqrt(dy * dy + dz * dz);
    assertNear(gap, short, "the lower bar cannot shorten");
    assert.ok(played.report.statements.some(({ answers }) => answers.some(({ outcome }) =>
      (outcome.type === "nearest" || outcome.type === "impossible") && outcome.remains.unit === "m")));
  });

  test("things go down a line, and each change waits for whoever is still busy", (): void => {
    // The second arm takes a thing at its side that points along +Z, so nothing is in its way at the goal.
    const side = (id: string): IAutoMovieFrameReference => ({ type: "offset", from: onPart(id, "middle"), by: { position: { x: 0, y: 0, z: 0.04 }, rotation: turnedBy("x", 90) } });
    const on = (table: string, x: number): IAutoMovieFrameReference => ({ type: "offset", from: onPart(table, "top"), by: { position: { x, y: 0, z: 0 }, rotation: turnedBy("y", 0) } });
    const item = (id: string, x: number): AutoMovieMotionCollaboration.IBucketBrigade.IItem => ({
      lifts: { support: { a: on("source", x), b: onPart(id, "bottom"), clear: 0.03 }, grip: { a: tip("one"), b: onPart(id, "top"), hold: OPEN }, arrives: 0.8, loads: 0.2, closes: null, carry: null, stays: 0, pose: UNSTATED },
      passes: [{
        offers: { end: onPart(id, "middle"), target: worldAt(MEETS), arrives: 0.6, stance: UNSTATED }, dwell: 0.2, receives: UNSTATED, returns: [],
        takes: { grip: { a: tip("two"), b: side(id), hold: OPEN }, closes: null, opens: null },
      }],
      stacks: { place: { a: on("goal", x), b: onPart(id, "bottom"), clear: 0.03 }, arrives: 0.7, releases: 0.1, opens: null, returns: null, stays: null, pose: UNSTATED },
    });
    const cube = (id: string, x: number) => placeBox({ id, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x, y: 0.64, z: 0.42 } });
    const table = (id: string, z: number) => placeBox({ id, half: { x: 0.25, y: 0.3, z: 0.08 }, mass: null, at: { x: 0, y: 0.3, z } });
    const { played, detail } = playRelay({
      seconds: 4.6, bodies: [...both, table("source", 0.42), table("goal", 0.78), cube("first", -0.12), cube("second", 0.12)],
      statements: [AutoMovieMotionCollaboration.bucketBrigadePass({ id: "line", from: STAGE_START, bearings: [], balanced: [], items: [item("first", -0.12), item("second", 0.12)] })],
    });
    const seconds: readonly (readonly [string, number])[] = [
      ["way/item0Step1/offered", 1.6], ["way/item0Step1/leaves", 1.8], ["placed0", 2.5],
      // The first arm takes the second thing once it has given the first one away.
      ["way/item1Step0/begin", 1.8], ["way/item1Step1/begin", 2.8], ["way/item1Step1/offered", 3.4], ["placed1", 4.3], ["end", 4.4],
    ];
    for (const [name, second] of seconds) assertNear(played.second(`line/${name}`), second, `${name}, ${detail}`);
    for (const [id, x, shift] of [["first", -0.12, 0], ["second", 0.12, 1.8]] as const) {
      assertNear(distanceOf(played.frame(id, "middle", shift + 0.5).position, { x, y: 0.64, z: 0.42 }), 0, `${id} lies at its source`);
      for (const second of [0.8, 1.3, 1.8]) assertNear(distanceOf(played.frame(id, "top", shift + second, "left").position, played.frame("one", "tip", shift + second, "left").position), 0, `${id} with the first arm at ${shift + second}, ${detail}`);
      for (const second of [1.6, 2.2, 2.6]) {
        const { position } = played.frame("two", "tip", shift + second, "left");
        assertNear(distanceOf(played.frame(id, "middle", shift + second, "left").position, position), 0.04, `${id} with the second arm at ${shift + second}, ${detail}`);
        for (const face of ["top", "bottom"]) assertNear(distanceOf(played.frame(id, face, shift + second, "left").position, position), 0.04 * Math.SQRT2, `${face} of ${id} at ${shift + second}`);
      }
      assertNear(distanceOf(played.frame(id, "middle", 4.6).position, { x, y: 0.64, z: 0.78 }), 0, `${id} lies at its goal`);
    }
  });

  test("each holder opens at release and the receiving jaw stays closed until the stack bears the load", (): void => {
    const jaw = { body: "two", of: "jaw" };
    const side = (y: number, z: number): IAutoMovieFrameReference => ({
      type: "offset", from: onPart("bucket", "middle"), by: { position: { x: 0, y, z }, rotation: turnedBy("y", 0) },
    });
    // Each tip stands 20 mm clear of the load. The jaw extends 50 mm past the receiving tip.
    const { played } = playRelay({
      seconds: 3.4,
      bodies: [
        both[0]!, placeJawedReacher({ id: "two", length: 0.45, at: { x: 0, y: 0, z: 1.2 }, facing: 180, values: { turn: 20, lift: 55, bend: -110 } }),
        placeReacher({ id: "giver", length: 0.2, at: { x: -2, y: 0, z: 0 } }),
        placeReacher({ id: "receiver", length: 0.2, at: { x: 2, y: 0, z: 0 } }),
        tableAt("source", 0.42),
        placeBox({ id: "bucket", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x: 0, y: 0.64, z: 0.42 } }),
        placeBox({ id: "goal", half: { x: 0.25, y: 0.3, z: 0.08 }, mass: null, at: { x: 0, y: 0.51, z: 0.7 } }),
      ],
      statements: [AutoMovieMotionCollaboration.bucketBrigadePass({
        id: "line", from: STAGE_START, bearings: [], balanced: [],
        items: [{
          lifts: {
            ...LIFT, grip: { a: tip("one"), b: side(0.06, 0), hold: OPEN },
            arrives: 0.8, loads: 0.2, closes: null, carry: null, stays: 0, pose: UNSTATED,
          },
          passes: [{
            offers: { end: onPart("bucket", "middle"), target: worldAt({ x: 0, y: 0.85, z: 0.6 }), arrives: 0.6, stance: UNSTATED },
            dwell: 0.3, receives: UNSTATED, returns: [],
            takes: {
              grip: { a: tip("two"), b: side(0, 0.06), hold: OPEN },
              closes: {
                on: { bodies: ["bucket"] }, depth: 0, opens: [{ coordinate: jaw, value: 0.1 }], parts: null,
                members: [{ solid: { body: "two", part: "jaw" }, by: [jaw], later: 0, spread: 0.001 }],
              },
              opens: { bends: [{ coordinate: { body: "giver", of: "bend" }, value: -40 }], arrives: 0.3 },
            },
          }],
          stacks: {
            place: { a: onTable("goal", 0), b: onPart("bucket", "bottom"), clear: 0.03 },
            arrives: 0.7, releases: 0.3, returns: null, stays: 0.4, pose: UNSTATED,
            opens: { bends: [{ coordinate: { body: "receiver", of: "bend" }, value: -50 }], arrives: 0.3 },
          },
        }],
      })],
    });
    const pass = "line/way/item0Step1";
    const stack = "line/way/item0Step2";
    const beats = ["line/way/item0Step0/contact", "line/way/item0Step0/lifts", `${pass}/offered`, `${pass}/leaves`, `${stack}/contact`, `${stack}/leaves`];
    for (const [index, second] of [0.8, 1, 1.6, 1.9, 2.6, 2.9].entries())
      assertNear(played.second(beats[index]!), second, beats[index]!);
    for (const body of ["one", "two", "giver", "receiver", "bucket"])
      assertActJoins(played, body, body === "bucket" ? ["top", "middle"] : ["tip"], beats);
    assertNear(played.second("line/end"), 2.9, "the line ends at release");
    assertNear(played.second(`${stack}/way/places/end`), 3.3, "the stack supports the load for another 0.4 seconds");
    assertNear(played.value("giver", "bend", 1.6), -80, "giver before opening", 0.5);
    assertNear(played.value("giver", "bend", 1.9), -40, "giver at release", 0.5);
    assertNear(played.value("receiver", "bend", 2.6), -80, "receiver before opening", 0.5);
    assertNear(played.value("receiver", "bend", 2.9), -50, "receiver at release", 0.5);
    assertNear(played.second(`${pass}/way/closes/closed`), 1.9, "the receiver closes before the giver withdraws");
    assertNear(played.second(`${pass}/way/closes/end`), 2.9, "the jaw holds through placement");
    const gap = readClosingGap(played, "two", ["jaw"], "bucket");
    const closing = gap(1.6, 1.9, 30);
    assert.ok(closing.first.least > 0.001 && closing.shown.shown.least >= 0, JSON.stringify(closing));
    const held = gap(1.9, 2.9, 100);
    assert.ok(held.shown.shown.least >= 0, JSON.stringify(held));
    for (const sample of [closing.last, held.first, held.last]) assertNear(sample.least, 0, "jaw against the load", 0.001);
    for (const second of [2.6, 2.9, 3.1, 3.3])
      assertNear(distanceOf(played.frame("bucket", "middle", second, "left").position, { x: 0, y: 0.85, z: 0.7 }), 0, `on the stack at ${second}`);
  });

  test("a holder comes at the asked second, whether or not a member closes behind it, it carries the thing on and its begin is free", (): void => {
    const choices: readonly (readonly [closing: boolean, carrying: boolean, free: boolean])[] = [false, true].flatMap((free) =>
      [false, true].flatMap((carrying) => [false, true].map((closing) => [closing, carrying, free] as const)));
    const rows = choices.map(([closing, carrying, free]) => {
      const { played, errors } = drawActs({
        seconds: 1.5, bodies: lifters(),
        // A free begin comes as early as it may, and here nothing holds it back.
        statements: [comesLast("ready", [STAGE_START]), AutoMovieMotionHandling.pickUp({
          ...LIFT, ...(closing ? {} : { closes: null }), id: "lifts", from: free ? at("ready") : STAGE_START, holds: null, carry: carrying ? CARRY : null, stays: null, stance: UNSTATED,
        })],
      });
      const { limits, rounds } = played.report;
      return {
        closing, carrying, free, ready: played.second("ready"), begin: played.second("lifts/begin"),
        contact: played.second("lifts/contact"), lifts: played.second("lifts/lifts"),
        gaps: [0.6, 0.75, ...(carrying ? [1.15] : [])].flatMap((second) =>
          (["left", "right"] as const).map((side) => distanceOf(
            played.frame("one", "tip", second, side).position, played.frame("bucket", "top", second, side).position,
          ))),
        errors: errors.map(({ reason }) => reason), rounds, limits: limits.filter(({ answer }) => answer.outcome.type !== "met"),
        trace: errors.length ? traceActFailure(played) : undefined,
        first: errors.length ? traceContact(played, [
          played.second("lifts/contact"), played.second("lifts/lifts"),
          ...limits.filter(({ answer }) => answer.outcome.type !== "met")
            .map(({ answer }) => answer.interval.start).sort((a, b) => a - b).slice(0, 1),
        ], { one: ["tip"], finger: ["tip"], bucket: ["top"] }) : undefined,
      };
    });
    // The far bar of the finger starts 10 degrees below level and meets the edge of the bucket at 37.1. From rest to
    // rest in 0.15 s that needs at least 4 * 27.1 / 0.15^2 = 4818 of the 7200 degrees per second squared of its joint.
    for (const row of rows) {
      const { contact, lifts, gaps, errors, limits } = row;
      const detail = JSON.stringify([row, ...rows.filter((other) => other !== row)]);
      assert.deepEqual([row.ready, row.begin], [0, 0], detail);
      assertNear(contact, 0.6, `contact, ${detail}`);
      assertNear(lifts, 0.75, `lift, ${detail}`);
      assert.deepEqual(errors, [], detail);
      assert.deepEqual(limits, [], detail);
      for (const gap of gaps) assertNear(gap, 0, `the hand holds the bucket, ${detail}`);
    }
  });

  describe("Two changes of holder", () => {
    let two: ReturnType<typeof playTwoChanges>;
    beforeAll(() => {
      two = playTwoChanges();
    });

    test("covers a two-change relay line, bearings/balanced stance, carry, returns, and closing members", (): void => {
      const { played, detail } = two;
    assertRootBearing(played, "relay", "one", 0);
      assertNear(distanceOf(played.frame("bucket", "middle", 4.3).position, { x: 0, y: 0.64, z: 1.75 }), 0, `bucket passed across 2 changes to goal, ${detail}`);
      assertNear(distanceOf(played.frame("one", "tip", 2.2).position, BACK1), 0, `first holder returned, ${detail}`);
      assertNear(distanceOf(played.frame("three", "tip", played.second("relay/end")).position, BACK3), 0, `last holder returned, ${detail}`);
    });

    test("an arm that gives a thing away goes on from its pose, within its joint speed, and returns when its own return ends", (): void => {
      const { played, detail } = two;
      const { motion, reader } = played;
      const secondOf = (...path: readonly string[]): number => {
        const found = motion.instants.filter(({ statement }): boolean => statement.path.slice(-path.length).join("/") === path.join("/"));
        assert.equal(found.length, 1, `${path.join("/")} is one moment, ${detail}`);
        return found[0]!.second ?? assert.fail(`${path.join("/")} has no second, ${detail}`);
      };
      const back: number = secondOf("returns0", "end");
      const index: number = motion.bodies.findIndex(({ id }): boolean => id === "one");
      const rows = [secondOf("item0Step1", "offered"), secondOf("item0Step1", "leaves"), back].map((second: number) => {
        const [before, after] = (["left", "right"] as const).map((side) => {
          const state = reader.read({ second, side, rates: true }).bodies[index];
          assert.ok(state?.type === "present" && state.rates !== null);
          return { values: [...state.values], rates: [...state.rates], miss: distanceOf(played.frame("one", "tip", second, side).position, BACK1) };
        });
        return { second, before: before!, after: after! };
      });
      const trace: string = JSON.stringify(rows);
      for (const { second, before, after } of rows)
        for (const [place, { of }] of motion.bodies[index]!.rig.coordinates.entries()) {
          // The staging of these acts states half a degree, and every joint of a reacher 720 degrees per second.
          assertNear(after.values[place]!, before.values[place]!, `${of} at ${second}, ${trace}`, 0.5);
          for (const { rates } of [before, after]) assert.ok(Math.abs(rates[place]!) <= 720, `speed of ${of} at ${second}, ${trace}`);
        }
      for (const { miss } of [rows[2]!.before, rows[2]!.after]) assertNear(miss, 0, `first holder at the end of its own return, ${trace}`);
    });
  });
});

test("A queued item rests on its source until its own turn, also with the bodies in reverse order", (): void => {
  const observe = (count: 1 | 2, support: boolean, reversed: boolean) => {
    const boxAt = (index: number) => reversed ? ["brass", "copper"][index]! : ["oak", "ash"][index]!;
    const x = (index: number) => (index === 0 ? -1 : 1) * (reversed ? -0.12 : 0.12);
    const top = (surface: string, index: number): IAutoMovieFrameReference => ({
      type: "offset", from: onPart(surface, "top"),
      by: { position: { x: x(index), y: 0, z: 0 }, rotation: turnedBy("y", 0) },
    });
    const item = (index: number): AutoMovieMotionCollaboration.IBucketBrigade.IItem => {
      const id = boxAt(index);
      return {
        lifts: {
          support: { a: top("bench", index), b: onPart(id, "bottom"), clear: 0.03 },
          grip: { a: tip("one"), b: onPart(id, "top"), hold: OPEN }, arrives: 0.8, loads: 0.2,
          closes: null, carry: null, stays: 0, pose: UNSTATED,
        },
        passes: [{
          offers: { end: onPart(id, "middle"), target: worldAt(MEETS), arrives: 0.6, stance: UNSTATED },
          dwell: 0.2, receives: UNSTATED, returns: [],
          takes: {
            grip: {
              a: tip("two"), hold: OPEN,
              b: { type: "offset", from: onPart(id, "middle"), by: { position: { x: 0, y: 0, z: 0.04 }, rotation: turnedBy("x", 90) } },
            },
            closes: null, opens: null,
          },
        }],
        stacks: {
          place: { a: top("shelf", index), b: onPart(id, "bottom"), clear: 0.03 }, arrives: 0.7,
          releases: 0.1, opens: null, returns: null, stays: null, pose: UNSTATED,
        },
      };
    };
    const bodies = [
      ...both,
      ...["bench", "shelf"].map((id, index) => placeBox({
        id, half: { x: 0.25, y: 0.3, z: 0.08 }, mass: null, at: { x: 0, y: 0.3, z: index === 0 ? 0.42 : 0.78 },
      })),
      ...Array.from({ length: count }, (_, index) => placeBox({
        id: boxAt(index), half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x: x(index), y: 0.64, z: 0.42 },
      })),
    ];
    const { played, errors } = drawActs({
      seconds: 4.6, bodies: reversed ? bodies.reverse() : bodies,
      statements: [
        AutoMovieMotionCollaboration.bucketBrigadePass({
          id: "queue", from: STAGE_START, bearings: [], balanced: [], items: count === 1 ? [item(0)] : [item(0), item(1)],
        }),
        ...(support ? [AutoMovieMotionContact.hold({
          id: "waiting", from: STAGE_START, a: top("bench", 1), b: facing(onPart(boxAt(1), "bottom")),
          lasts: at("queue/way/item1Step0/begin"), stance: UNSTATED,
        })] : []),
      ],
    });
    const id = boxAt(count - 1);
    const begin = played.second("queue/way/item" + (count - 1) + "Step0/begin");
    const samples = [0, begin / 2, begin, begin + 0.5].map((second) => ({
      second, height: played.frame(id, "middle", second).position.y,
    }));
    const relations = played.motion.relations.filter(({ interval }) => interval.start < begin)
      .map(({ statement, interval }) => [statement.path.join("/"), interval.start, interval.end]);
    return { count, support, reversed, begin, samples, relations, errors: errors.map(({ reason }) => reason) };
  };
  const rows = [
    observe(1, false, false),
    observe(2, false, false), observe(2, true, false),
    observe(2, false, true), observe(2, true, true),
  ];
  const detail: string = JSON.stringify(rows);
  for (const { count, samples, begin } of rows) {
    assertNear(begin, count === 1 ? 0 : 1.8, detail);
    for (const { height } of samples) assertNear(height, 0.64, detail);
  }
  for (const { errors } of rows) assert.deepEqual(errors, [], detail);
});
