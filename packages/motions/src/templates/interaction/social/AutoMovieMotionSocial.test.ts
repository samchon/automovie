import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { GROUND } from "../../../internal/test/staging/GROUND";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { REACHER_HEIGHT } from "../../../internal/test/staging/REACHER_HEIGHT";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { armBase } from "../../../internal/test/staging/armBase";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertCutDeclaration } from "../../../internal/test/staging/assertCutDeclaration";
import { assertCutParity } from "../../../internal/test/staging/assertCutParity";
import { assertEventOrder } from "../../../internal/test/staging/assertEventOrder";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertMissed } from "../../../internal/test/staging/assertMissed";
import { assertMovingCut } from "../../../internal/test/staging/assertMovingCut";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRelationChange } from "../../../internal/test/staging/assertRelationChange";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { checkKnee } from "../../../internal/test/staging/checkKnee";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { missOf } from "../../../internal/test/staging/missOf";
import { pivotOf } from "../../../internal/test/staging/pivotOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeJawedReacher } from "../../../internal/test/staging/placeJawedReacher";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { playInterrupted } from "../../../internal/test/staging/playInterrupted";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { readClosingGap } from "../../../internal/test/staging/readClosingGap";
import { readJumpSupport } from "../../../internal/test/staging/readJumpSupport";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { stageWork } from "../../../internal/test/staging/stageWork";
import { traceActFailure } from "../../../internal/test/staging/traceActFailure";
import { traceContact } from "../../../internal/test/staging/traceContact";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { walkerHips } from "../../../internal/test/staging/walkerHips";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionWalk } from "../../locomotion/walking/AutoMovieMotionWalk";
import { AutoMovieMotionSocial } from "./AutoMovieMotionSocial";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const MEETS: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.6 };
const BACK: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.45 };
const tip = (id: string) => onPart(id, "tip");
/** Two arms that face each other over `x`, each in reach of the middle between them. */
const pair = (one: string, two: string, x = 0) => [
  placeReacher({ id: one, length: 0.5, at: { x, y: 0, z: 0 } }), placeReacher({ id: two, length: 0.5, at: { x, y: 0, z: 1.2 }, facing: 180 }),
];
/** The second end follows the first one. */
const clasp = (one: string, two: string) => ({ a: tip(one), b: tip(two), hold: OPEN, lead: 1 });
const place = (id: string, target: IAutoMovieVector3, arrives: number) => ({ end: tip(id), target: worldAt(target), arrives, stance: UNSTATED });
const box = (id: string, at: IAutoMovieVector3) => placeBox({ id, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at });
/** A joint that shows a sign or opens. */
const member = placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 } });
const bend = (value: number) => [{ coordinate: { body: "member", of: "bend" }, value }] as const;

/** Read every landing from both sides, including the steps after the cycle. */
function checkLanding(
  { played, errors }: Pick<ReturnType<typeof drawActs>, "played" | "errors">,
  passes: number,
): void {
  const index = played.motion.bodies.findIndex(({ id }) => id === "walker");
  const walker = played.motion.bodies[index]!;
  // Four legs take turns every half second. The first swing ends with leg 0,
  // and the last leg has no new support when the walk ends.
  const hips = walkerHips(4);
  const order = [0, 3, 1, 2];
  const knees = hips.map((_, leg) => walker.rig.coordinates.findIndex(({ of }) => of === "knee" + leg));
  const landings = Array.from({ length: passes * 4 + 2 }, (_, i) => {
    const leg = order[i % 4]!;
    const at = (i + 1) / 2;
    const knee = knees[leg]!;
    // The trunk passes the foot midway through its 1.6 s stance.
    const hip = hips[leg]!;
    const target = { ...hip, z: hip.z + 0.24 * (at + 0.8) };
    const sides = (["left", "right"] as const).map((side) => {
      const sample = played.reader.read({ second: at, side, rates: true });
      const state = sample.bodies[index];
      assert.ok(state?.type === "present" && state.rates);
      return { side, foot: played.pose("walker", sample)("foot" + leg).position, angle: state.values[knee]!, rate: state.rates[knee]! };
    });
    return { leg, at, target, sides };
  });
  const strict: checkKnee.IExcess[] = [];
  const limit = checkKnee.limit(played.motion.interval.end - played.motion.interval.start, 0.001);
  for (const leg of order) {
    const knee = knees[leg]!;
    const curve = played.motion.curves[walker.coordinates[knee]!]!;
    checkKnee(curve, leg, checkKnee.limit(0, 0), strict);
  }
  // The final curves include the base motion. Compare both extrema again
  // against the walk's single time allowance without rereading the curves.
  const excessive = strict.filter(({ left, right }) => !(Math.abs(left) <= limit && Math.abs(right) <= limit));
  const incoming = () => {
    const knee = knees[0]!;
    const { times, coefficients } = played.motion.curves[walker.coordinates[knee]!]!;
    return Array.from(times).flatMap((start, i) => {
      const end = times[i + 1];
      if (end === undefined || start >= 0.5 || end <= 0.4) return [];
      const h = end - start;
      const offset = 4 * i;
      return [{
        start, end,
        from: AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, offset, 0),
        to: AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, offset, h),
        incoming: AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, offset, 0),
        outgoing: AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, offset, h),
      }];
    }).reverse();
  };
  const evidence = () => JSON.stringify({
    incoming: incoming(), landings, strict, limit, excessive, trace: errors.length ? traceActFailure(played) : undefined,
    first: traceContact(played, [...excessive].sort((a, b) => a.start - b.start).slice(0, 1)
      .flatMap(({ start, end }) => [start, end]), { walker: order.map((leg) => "foot" + leg) }),
    rounds: played.report.rounds,
    limits: played.report.limits.filter(({ limit }) => limit.part?.startsWith("knee")),
    errors: errors.map(({ kind, path, reason }) => ({ kind, path, reason })),
  });
  if (errors.length) assert.deepEqual(errors, [], evidence());
  if (excessive.length) assert.fail(evidence());
  for (const { sides, target } of landings) {
    for (const { rate, foot } of sides) {
      assertNear(distanceOf(foot, target), 0, evidence);
      if (Math.abs(rate) > 1080) assert.fail(evidence());
    }
    assertNear(sides[0]!.angle, sides[1]!.angle, evidence, 1e-8);
  }
}

function assertSeconds(played: IPlayedActs, act: string, seconds: Readonly<Record<string, number>>, evidence: string = ""): void {
  for (const [name, second] of Object.entries(seconds)) assertNear(played.second(`${act}/${name}`), second, name + evidence);
  // At a shared second the event reader orders these sibling instants by id.
  assertEventOrder(played, Object.keys(seconds).map((name) => `${act}/${name}`));
}

/** The two tips approach and part without a blow. Neither slides through the other during the hold. */
function assertClasp(played: IPlayedActs, a: string, b: string, contact: string, leaves: string): void {
  for (const beat of [contact, leaves]) for (const side of ["left", "right"] as const) {
    const velocity = (id: string) => velocityAt(played, id, "tip", played.second(beat), side);
    assertNear(distanceOf(velocity(a), velocity(b)), 0, a + " and " + b + " at " + beat + " from the " + side);
  }
}

function assertFlight(played: IPlayedActs, share: number): string {
  const low: number = played.second("bumps/low");
  const leave: number = played.second("bumps/leave");
  const contact: number = played.second("bumps/contact");
  const parts: number = played.second("bumps/parts");
  const land: number = played.second("bumps/land");
  const gaps = [contact, parts].map((second) => distanceOf(
    played.frame("one", "flank0", second, "left").position,
    played.frame("two", "flank1", second, "left").position,
  ));
  const roots = [low, leave, contact, parts, land].map((second) => ["one", "two"].map((id) => played.frame(id, null, second).position));
  const labels: string = JSON.stringify({ low, leave, contact, parts, land, gaps, roots });
  assertNear(contact, leave + share * (land - leave), labels);
  assertNear(parts - contact, 0.05, labels);
  for (const gap of gaps) assertNear(gap, 0, labels);
  return labels;
}

function assertTogether(played: IPlayedActs, one: string, two: string, seconds: readonly number[]): void {
  for (const second of seconds) assertNear(distanceOf(played.frame(one, "tip", second, "left").position, played.frame(two, "tip", second, "left").position), 0, `${one} and ${two} at ${second}`);
}

function assertAt(played: IPlayedActs, id: string, target: IAutoMovieVector3, seconds: readonly number[]): void {
  for (const second of seconds) assertNear(distanceOf(played.frame(id, "tip", second, "left").position, target), 0, `${id} at ${second}`);
}

const attends = (id: string, target: string) => ({ frame: tip(id), axis: { x: 0, y: 1, z: 0 }, toward: onPart(target, "middle"), within: 2 });

function flightSides(played: Required<IPlayedActs>, group: string) {
  const seconds = played.motion.instants.filter(({ statement }) => statement.path[0] === group &&
    ["leave", "contact", "parts", "land", "end"].includes(String(statement.path.at(-1))))
    .flatMap(({ second }) => second === null ? [] : [second]);
  const feet = ["foot0", "foot1", "foot2", "foot3"];
  return traceContact(played, seconds, { one: ["flank0", ...feet], two: ["flank1", ...feet] });
}

/** Read the original support, contact, landing and release independently of compiler findings. */
function jumpEvidence(played: Required<IPlayedActs>, group: string, apart: number | null) {
  const time = (name: string) => played.second(group + "/" + name);
  const leave = time("leave"), land = time("land"), end = time("end");
  const contact = apart === null ? time("air") : time("contact");
  const parts = apart === null ? contact : time("parts");
  const actors = apart === null ? ["one"] : ["one", "two"];
  const witness = 0.6387621313500691;
  const failures: string[] = [];
  const boundaries = [
    time("low"), 0.6233333333333333, witness, 0.6467078189300411, leave,
    contact, (contact + parts) / 2, parts, land, 1.5, end,
    ...played.report.limits.flatMap(({ answer: { worst } }) => worst !== null && worst > 0 && worst <= end ? [worst] : []),
  ];
  const sides = [...new Set(boundaries)].sort((a, b) => a - b).flatMap((second) => (["left", "right"] as const).map((side) => {
    const sample = played.reader.read({ second, side, rates: true });
    const active = Array.from(sample.relations, (i) => played.motion.relations[i]!.statement.path.join("/"));
    const holds = (start: number, stop: number) => side === "left"
      ? start < second && second <= stop : start <= second && second < stop;
    const stood = holds(0, leave) ? "leaves" : holds(land, end) ? "lands" : null;
    const touching = apart !== null && holds(contact, parts);
    const expected = actors.flatMap((_, index) => stood === null ? [] :
      walkerHips(4).map((_, leg) => group + "/way/" + (apart === null ? "" : "jumps" + index + "/way/") + stood + leg));
    if (touching) expected.push(group + "/way/meets0/way/holds");
    const gap = apart === null ? undefined : distanceOf(
      played.pose("one", sample)("flank0").position, played.pose("two", sample)("flank1").position,
    );
    const label = second + " " + side;
    if (expected.length !== active.length || expected.some((name) => !active.includes(name))) failures.push(label + " active");
    if (touching && !(gap! <= 0.001)) failures.push(label + " flank");
    const bodies = actors.map((id, i) => {
      const pose = played.pose(id, sample);
      const x = i * (apart ?? 0);
      const feet = walkerHips(4).map((hip, leg) => distanceOf(pose("foot" + leg).position, { ...hip, x: x + hip.x }));
      if (stood && feet.some((distance) => !(distance <= 0.001))) failures.push(label + " " + id + " feet");
      const support = stood && readJumpSupport(played, id, x, second, side);
      if (stood && !support) failures.push(label + " " + id + " missing support curve");
      if (support) {
        const { lift, across, along, shear, yaw } = support.margins;
        // Moments are in N m. A 1 mm contact tolerance applies at the measured normal load.
        if (!(lift >= 0 && shear >= 0 && Math.min(across, along, yaw) >= -0.001 * lift))
          failures.push(label + " " + id + " load");
      }
      return { id, feet, root: pose(null).position, support };
    });
    return { second, side, active, expected, gap, bodies };
  }));
  const seams = played.motion.bodies.flatMap(({ id, placements }, index) => {
    if (!actors.includes(id)) return [];
    const knots = new Set<number>();
    for (const root of placements) if (root.type === "free")
      for (const curve of [root.place, root.attitude])
        for (const t of played.motion.curves[curve]!.times)
          if (t > end && t > root.interval.start && t < root.interval.end) knots.add(t);
    return [...knots].map((second) => {
      const rate = (side: "left" | "right") => {
        const sample = played.reader.read({ second, side, rates: true }).bodies[index];
        assert(sample?.type === "present" && sample.velocities);
        return Array.from(sample.velocities.subarray(0, 6));
      };
      const left = rate("left"), right = rate("right");
      const diff = left.map((v, i) => v - right[i]!);
      const events = played.motion.events.filter((event) => event.second === second && event.bodies.includes(index));
      const linear = Math.hypot(...diff.slice(0, 3)), angularDegrees = Math.hypot(...diff.slice(3));
      if (!events.length && !(linear <= 0.001 && angularDegrees <= 0.5))
        failures.push(id + " rate jump without an event at " + second);
      return { id, second, linear, angularDegrees, events };
    });
  });
  stageWork.current()?.mark("jump contacts", { group, apart, failures, sides, seams });
  return { failures, sides, seams };
}

/** Start and finish on the same four world marks, lowering the trunk by 12 cm before takeoff. */
function jumpFromMarks(id: string, x: number): AutoMovieMotionSocial.IChestBump.IJump {
  const feet = walkerHips(4).map((hip, leg) => ({
    a: worldAt({ x: hip.x + x, y: 0, z: hip.z }), b: onPart(id, `foot${leg}`),
  }));
  return { leaves: feet, lands: feet, turns: null, air: UNSTATED, low: {
    ...UNSTATED, root: { frame: onPart(id), in: { type: "world" }, place: { x, y: 0.4, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } },
  } };
}

describe("Interrupting a social action while it is moving", () => {
  const start = { id: "act", from: STAGE_START, until: { type: "instant", id: "cut" } } as const;

  test("a withdrawn offer reaches neither the hook nor the stamp", () => {
    const props: AutoMovieMotionSocial.IPinkyPromise = {
      id: start.id, from: start.from, arrives: 1, bearings: [], balanced: [], offers: place("one", MEETS, 1), receives: UNSTATED,
      hook: { clasp: clasp("one", "two"), closes: [], loads: 0.1, shake: null },
      stamp: { a: tip("thumb"), b: tip("other"), hold: OPEN }, stamps: 0.4, presses: 0.3, returns: [place("one", BACK, 0.5)],
    };
    const bodies = [...pair("one", "two"), ...pair("thumb", "other", 1)];
    const promise = AutoMovieMotionSocial.pinkyPromise({ ...props, until: start.until });
    const played = playInterrupted(promise, bodies, "one", "tip", 0.5, []);
    assertSeconds(played, "act", { contact: 1, stamped: 1.5, leaves: 1.8, end: 2.3 });
    const whole = playActs({ bodies, statements: [AutoMovieMotionSocial.pinkyPromise(props)] });
    const hook = "hooks/way/clasps/way/holds";
    const clasped = ["act/way/" + hook];
    const stamped = [...clasped, "act/way/stamps/way/holds"];
    assertRelationChange(whole, whole.second("act/contact"), [], clasped);
    assertRelationChange(whole, whole.second("act/stamped"), clasped, stamped);
    assertRelationChange(whole, whole.second("act/leaves"), stamped, []);
    assertClasp(whole, "one", "two", "act/contact", "act/leaves");
    assertClasp(whole, "thumb", "other", "act/stamped", "act/leaves");
    assertCutParity(whole, played, "act", 0.5);

    // Cut the same gesture later, while the thumbs approach over an existing clasp.
    const pressing = playInterrupted(promise, bodies, "thumb", "tip", 1.3, [hook]);
    assertCutParity(whole, pressing, "act", 1.3);
    assertTogether(pressing, "one", "two", [1, 1.15, 1.3]);
    for (const body of ["one", "two", "thumb", "other"])
      assertActJoins(pressing, body, [null, "tip"], ["act/contact", "cut"]);
  });

  test("the final pump precedes a cut while the sign is opening", () => {
    const low = { x: 0, y: 0.7, z: 0.6 };
    const high = { ...low, y: 0.9 };
    const game = AutoMovieMotionSocial.rockPaperScissors({
      ...start, stance: UNSTATED, signs: bend(-30), opens: 0.3, stays: 0.5, returns: [],
      pumps: { period: { least: 0.5, most: 0.5 }, count: 2, touches: [], places: [
        { end: tip("one"), target: worldAt(high), share: 0.5, sets: null },
        { end: tip("one"), target: worldAt(low), share: 1, sets: null },
      ] },
      places: [{ end: tip("one"), target: worldAt(low), stance: UNSTATED }],
    });
    const played = playInterrupted(game, [member, placeReacher({ id: "one", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      "member", "tip", 1.15, []);
    assertSeconds(played, "act", { thrown: 1, shown: 1.3, end: 1.8 });
    assertSeconds(played, "act/way/pumps", { begin: 0, end: 1 });
    assertSeconds(played, "act/way/signs", { begin: 1, arrival: 1.3, end: 1.8 });
    const opening = played.value("member", "bend", 1.15, undefined, "left");
    assert.ok(-80 < opening && opening < -30, "the sign is part way open");
  });

  test("a cut while the clasp moves releases the grip before the next beat", () => {
    const props: AutoMovieMotionSocial.ISecretHandshake = {
      id: start.id, from: start.from, stance: UNSTATED, returns: [], beats: [
        { meets: [{ grip: clasp("palm", "other"), closes: null }], arrives: 0.8, loads: 0.1, stays: 0.4,
          draws: [place("palm", MEETS, 0.3)], pose: UNSTATED },
        { meets: [{ grip: clasp("fist", "second"), closes: null }], arrives: 0.5, loads: 0.1, stays: 0.3,
          draws: [], pose: UNSTATED },
      ],
    };
    const bodies = [...pair("palm", "other"), ...pair("fist", "second", 1)];
    const grip = "beats0/way/grips0/way/holds";
    const greeting = AutoMovieMotionSocial.secretHandshake({ ...props, until: start.until });
    const played = playInterrupted(greeting, bodies, "palm", "tip", 0.95, [grip]);
    assertSeconds(played, "act", { contact0: 0.8, leaves0: 1.2, contact1: 1.7, end: 2 });
    assertTogether(played, "palm", "other", [0.8, 0.9]);
    const whole = playActs({ bodies, statements: [AutoMovieMotionSocial.secretHandshake(props)] });
    assertCutParity(whole, played, "act", 0.95);
    assertRelationChange(whole, whole.second("act/contact0"), [], ["act/way/" + grip]);
    assertRelationChange(whole, whole.second("act/leaves0"), ["act/way/" + grip], []);
    assertRelationChange(whole, whole.second("act/contact1"), [], ["act/way/beats1/way/grips0/way/holds"]);
    assertTogether(whole, "palm", "other", [0.8, 0.95, 1.1, 1.2]);
    assertTogether(whole, "fist", "second", [1.7, 1.85, 2]);
    assertTogether(played, "palm", "other", [0.95]);
    for (const body of ["palm", "other"]) {
      assertActJoins(played, body, [null, "tip"], ["act/contact0", "cut"]);
      assertActJoins(whole, body, [null, "tip"], ["act/contact0", "act/leaves0"]);
    }
  });

  test("a cut in the crouch releases both jumpers before the meeting", () => {
    const bump = AutoMovieMotionSocial.chestBump({
      ...start, jumps: [jumpFromMarks("one", 0), jumpFromMarks("two", 0.3)], crouches: 0.4, pushes: 0.25, flies: 0.4,
      share: 0.5, dwell: 0.05, lasts: 0.5,
      meets: [{ a: onPart("one", "flank0"), b: onPart("two", "flank1"), hold: OPEN }],
    });
    const bodies = ["one", "two"].map((id, i) => placeWalker({ id, legs: 4, height: 0.52, speed: 0, x: i * 0.3 }));
    const contacts = [0, 1].flatMap((i) => [0, 1, 2, 3].map((leg) => "jumps" + i + "/way/leaves" + leg));
    const played = playInterrupted(bump, bodies, "one", "flank0", 0.2, contacts);
    assertMovingCut(played, "two", "flank1", 0.2);
    assertSeconds(played, "act", { low: 0.4, leave: 0.65, contact: 0.85, parts: 0.9, land: 1.05, end: 1.55 });
  });

  test("the crowd gesture and both starting footholds stop together before the first pass", () => {
    const steps = AutoMovieMotionWalk.evenSteps({
      stood: STAGE_START, begins: "act/way/walks/begin", stops: "act/way/walks/end",
      body: { id: "walker", names: { leftSole: "foot0", rightSole: "foot1" } }, by: "scene", on: "Sole",
      first: "right", loads: 0.4, lowers: -0.035, step: 0.16, passes: 1, seconds: 0.5, shared: 0.22, lifts: 0.02,
    });
    const course = AutoMovieMotionSocial.crowdNavigate({
      ...start, steps, gaps: [], shows: [{ begins: 0.05, bends: bend(-30), arrives: 0.4, lasts: 0.3 }], parts: [],
    });
    const walker = placeWalker({ id: "walker", legs: 2, height: 0.52, speed: 0, sole: { x: 0.03, z: 0.06 } });
    const played = playInterrupted(course, [member, walker], "member", "tip", 0.25, ["walks/way/beside0", "walks/way/beside1"]);
    assertNear(played.second("act/end"), 1.9, "the pass still sets the planned end");
    assertSeconds(played, "act/way/walks", { begin: 0, end: 1.9 });
    assertSeconds(played, "act/way/shows0", { begin: 0.05, arrival: 0.45, end: 0.75 });
    assertActJoins(played, "walker", [null, "foot0", "foot1"], ["cut"]);
  });

  test.each(["turn", "take", "peek"] as const)("a cut during a %s keeps the planned gaze clock", (kind) => {
    const look = attends("eyes", "sight");
    const eyes = placeReacher({ id: "eyes", length: 0.4, at: { x: 0, y: 0, z: 0 } });
    const bodies = [eyes, box("sight", { x: 0.6, y: 1, z: 2 })];
    if (kind === "peek") bodies.push(placeReacher({ id: "face", length: 0.5, at: { x: 1, y: 0, z: 0 } }));
    if (kind === "take") bodies.push(box("away", { x: -0.6, y: 1, z: 2 }));
    const act = kind === "turn"
      ? AutoMovieMotionSocial.turnToSpeaker({ ...start, pivot: null, looks: [{ ...look, begins: 0, arrives: 0.5 }], lasts: 0.6 })
      : kind === "take"
        ? AutoMovieMotionSocial.doubleTake({ ...start, takes: [
            { looks: [look], arrives: 0.5, stays: 0.3, shows: null },
            { looks: [attends("eyes", "away")], arrives: 0.5, stays: 0.4, shows: null },
          ] })
        : AutoMovieMotionSocial.peek({
            ...start, stance: UNSTATED, leans: place("face", { ...MEETS, x: 1 }, 0.5),
            looks: [look], rests: [], stays: 0.7, returns: [],
          });
    const played = playInterrupted(act, bodies, "eyes", "tip", 0.25, []);
    const arrival = kind === "turn" ? "faced" : kind === "take" ? "arrival0" : "out";
    assertNear(played.second("act/" + arrival), 0.5, "planned gaze arrival");
    if (kind === "take") {
      assertSeconds(played, "act/way/looks0Part0", { begin: 0, arrival: 0.5, end: 0.8 });
      assertSeconds(played, "act/way/looks1Part0", { begin: 0.8, arrival: 1.3, end: 1.7 });
    } else assertSeconds(played, "act/way/looks0", { begin: 0, arrival: 0.5, end: kind === "turn" ? 1.1 : 1.2 });
    assertNear(played.second("act/end"), kind === "turn" ? 1.1 : kind === "take" ? 1.7 : 1.2, "planned end");
  });
});

describe("What bodies do with each other in company", (): void => {
  test.each([false, true])("two ends stay hooked until the stamp upon them is over, offered place %s", (offered): void => {
    const played = playActs({
      seconds: 2.6, bodies: [...pair("one", "two"), ...pair("thumb", "other", 1), member],
      statements: [AutoMovieMotionSocial.pinkyPromise({
        id: "promises", from: STAGE_START, arrives: 1, bearings: [], balanced: [], offers: offered ? place("one", MEETS, 1) : null,
        receives: offered ? UNSTATED : { ...UNSTATED, joints: [{ body: "member", ramp: 0.7, pace: { type: "keyed" }, keys: [{ before: 0, values: [{ of: "bend", value: -60 }] }] }] },
        hook: { clasp: clasp("one", "two"), closes: [], loads: 0.1, shake: null }, stamp: { a: tip("thumb"), b: tip("other"), hold: OPEN }, stamps: 0.4, presses: 0.3, returns: [place("one", BACK, 0.5)],
      })],
    });
    assertSeconds(played, "promises", { contact: 1, stamped: 1.5, leaves: 1.8, end: 2.3 });
    if (offered) assertAt(played, "one", MEETS, [1, 1.4, 1.8]);
    assertNear(played.value("member", "bend", 1), offered ? -80 : -60, "receiving pose", 0.5);
    assertTogether(played, "one", "two", [1, 1.4, 1.8]);
    assertClasp(played, "one", "two", "promises/contact", "promises/leaves");
    assertClasp(played, "thumb", "other", "promises/stamped", "promises/leaves");
    assertTogether(played, "thumb", "other", [1.5, 1.6, 1.8]);
    assertAt(played, "one", BACK, [2.3]);
    for (const body of ["one", "two", "thumb", "other"]) assertActJoins(played, body, [null, "tip"], ["promises/contact", "promises/stamped", "promises/leaves", "promises/end"]);
  });

  test.each([[2, false], [3, false], [2, true]] as const)("after %d beats all signs open at one moment, balanced %s", (count, weighted): void => {
    const base = weighted ? armBase("plays", "member", "solid") : null;
    const low: IAutoMovieVector3 = { x: 0.4, y: 0.7, z: 0.6 };
    const high: IAutoMovieVector3 = { ...low, y: 0.9 };
    const at = (id: string, target: IAutoMovieVector3, share: number) => ({ end: tip(id), target: worldAt(target), share, sets: null });
    const left = (target: IAutoMovieVector3): IAutoMovieVector3 => ({ ...target, x: -target.x });
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "one", length: 0.5, at: { x: 0.4, y: 0, z: 0 } }), placeReacher({ id: "two", length: 0.5, at: { x: -0.4, y: 0, z: 0 } }), ...(base ? [base.mount(placeReacher({ id: "member", length: 0.3, at: { x: 0, y: 0, z: 0 } })), base.floor] : [member])],
      statements: [AutoMovieMotionSocial.rockPaperScissors({
        id: "plays", from: STAGE_START, stance: { bearings: base ? [base.bearing] : [], balanced: base?.balanced ?? [] }, signs: bend(-30), opens: 0.3, stays: 0.5, returns: [],
        pumps: { period: { least: 0.5, most: 0.5 }, count, touches: [], places: [at("one", high, 0.5), at("two", left(high), 0.5), at("one", low, 1), at("two", left(low), 1)] },
        places: [{ end: tip("one"), target: worldAt(low), stance: UNSTATED }, { end: tip("two"), target: worldAt(left(low)), stance: UNSTATED }],
      })],
    });
    base?.check(played);
    const thrown: number = 0.5 * count;
    assertSeconds(played, "plays", { thrown, shown: thrown + 0.3, end: thrown + 0.8, leaves: thrown + 0.8 });
    for (let beat = 1; beat <= count; beat++) {
      assertAt(played, "one", low, [0.5 * beat]);
      assertAt(played, "two", left(low), [0.5 * beat]);
      assertAt(played, "two", left(high), [0.5 * beat - 0.25]);
    }
    assertNear(played.value("member", "bend", thrown), -80, "the sign is closed at the last beat", 0.51);
    for (const later of [0.3, 0.5, 0.8]) assertNear(played.value("member", "bend", thrown + later), -30, `the sign at ${later}`, 0.51);
    for (const body of ["one", "two", "member"]) assertActJoins(played, body, [null, "tip"], ["plays/thrown", "plays/shown", "plays/leaves"]);
  });

  test.each(["none", "fixed", "weighted"])("each beat has its own ends, and the next ones wait for it, bearing %s", (bearing): void => {
    const base = bearing === "weighted" ? armBase("greets", "palm", "solid") : null;
    const beat = (one: string, two: string, arrives: number, stays: number, draws: readonly ReturnType<typeof place>[]) =>
      ({ meets: [{ grip: clasp(one, two), closes: null }] as const, arrives, loads: 0.1, stays, draws, pose: UNSTATED });
    const played = playActs({
      seconds: 2.6, bodies: [...pair("palm", "palms").map((arm) => base && arm.id === "palm" ? base.mount(arm) : arm), ...pair("fist", "fists", 1), ...(base ? [base.floor] : [])],
      statements: [AutoMovieMotionSocial.secretHandshake({
        id: "greets", from: STAGE_START, stance: { bearings: base ? [base.bearing] : bearing === "fixed" ? [{ type: "stays", end: onPart("palm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] : [], balanced: base?.balanced ?? [] },
        beats: [beat("palm", "palms", 0.8, 0.4, [place("palm", MEETS, 0.3)]), beat("fist", "fists", 0.5, 0.3, [])], returns: [place("fist", { ...BACK, x: 1 }, 0.4)],
      })],
    });
    base?.check(played);
    if (bearing === "fixed") assertRootBearing(played, "greets", "palm", 0);
    assertSeconds(played, "greets", { contact0: 0.8, leaves0: 1.2, contact1: 1.7, leaves1: 2, end: 2.4 });
    assertTogether(played, "palm", "palms", [0.8, 1, 1.2]);
    assertClasp(played, "palm", "palms", "greets/contact0", "greets/leaves0");
    assertClasp(played, "fist", "fists", "greets/contact1", "greets/leaves1");
    assertAt(played, "palm", MEETS, [1.1, 1.2]);
    assertAt(played, "fist", played.frame("fist", "tip", 0).position, [0.6, 1.2]);
    assertTogether(played, "fist", "fists", [1.7, 1.8, 2]);
    for (const body of ["palm", "palms", "fist", "fists"]) assertActJoins(played, body, [null, "tip"], ["greets/contact0", "greets/leaves0", "greets/contact1", "greets/leaves1", "greets/end"]);
  });

  test("two bodies that stand apart jump at one moment, touch in the air and land where they stood", (): void => {
    meetInFlight(0.3, false);
  });

  // The legs stand 0.1 m aside of each root and are 0.03 m thick, so the roots need more than 0.23 m between them.
  test.each([0.25, 0.3])("the flight contact is independent of the clock when the roots start %s m apart", (apart): void => {
    meetInFlight(apart, true);
  });

  test.each(["single", "close", "separate"] as const)("the first takeoff and the knee clock with %s supports", (kind): void => {
    const apart = kind === "separate" ? 0.3 : 0.25;
    const one = placeWalker({ id: "one", legs: 4, height: 0.52, speed: 0 });
    const two = placeWalker({ id: "two", legs: 4, height: 0.52, speed: 0, x: apart });
    const clock = { id: "starts", from: STAGE_START, crouches: 0.4, pushes: 0.25, flies: 0.4, lasts: 0.5 };
    const { played, errors } = drawActs({
      seconds: 1.8,
      bodies: kind === "single" ? [one] : [one, two],
      statements: [kind === "single"
        ? AutoMovieMotionPassage.jump({ ...clock, ...jumpFromMarks("one", 0), air: { ...UNSTATED, share: 0.5 } })
        : AutoMovieMotionSocial.chestBump({
            ...clock, jumps: [jumpFromMarks("one", 0), jumpFromMarks("two", apart)], share: 0.5, dwell: 0.05,
            meets: [{ a: onPart("one", "flank0"), b: onPart("two", "flank1"), hold: OPEN }],
          })],
    });
    const times = ["low", "leave", kind === "single" ? "air" : "contact", "land"].map((name) => played.second(`starts/${name}`));
    const poses = times.map((t) => ({
      t, root: played.frame("one", null, t, "left"), knees: [0, 1].map((leg) => played.value("one", `knee${leg}`, t, "bend", "left")),
      gap: kind === "single" ? null : distanceOf(played.frame("one", "flank0", t, "left").position, played.frame("two", "flank1", t, "left").position),
    }));
    const controls = jumpEvidence(played, "starts", kind === "single" ? null : apart);
    const limits = played.report.limits.filter(({ limit }) => limit.part === "knee1");
    const duration = played.report.rounds.filter(({ work }) => work === "duration");
    const evidence = JSON.stringify({
      kind, poses, limits, duration, controls, errors: errors.map(({ reason }) => reason), trace: errors.length ? traceActFailure(played) : undefined,
      sides: errors.length ? flightSides(played, "starts") : undefined,
    });
    assert.deepEqual({ errors, failures: controls.failures }, { errors: [], failures: [] }, evidence);
    if (kind !== "single") assertNear(poses[2]!.gap!, 0, evidence);
    for (const [i, second] of [0.4, 0.65, 0.85, 1.05].entries()) assertNear(times[i]!, second, evidence);
  });

  function meetInFlight(apart: number, fixed: boolean): void {
    // Each flank lies 0.1 m from its own root.
    const height: number = 0.52;
    const jump = (id: string, x: number): AutoMovieMotionSocial.IChestBump.IJump => {
      const feet = walkerHips(4).map((hip, leg) => ({ a: { type: "offset" as const, from: onPart("ground", "top"), by: { position: { x: x + hip.x, y: 0, z: hip.z }, rotation: LEVEL } }, b: onPart(id, `foot${leg}`) }));
      return { leaves: feet, lands: feet, turns: null, air: UNSTATED, low: { ...UNSTATED, root: { frame: onPart(id), in: { type: "world" }, place: { x, y: 0.4, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } } } };
    };
    const { played, errors } = drawActs({
      seconds: 1.8,
      bodies: [
        placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }),
        placeWalker({ id: "one", legs: 4, height, speed: 0 }), placeWalker({ id: "two", legs: 4, height, speed: 0, x: apart }),
      ],
      statements: [AutoMovieMotionSocial.chestBump({
        id: "bumps", from: STAGE_START, jumps: [jump("one", 0), jump("two", apart)],
        crouches: fixed ? { ...STAGE_START, offset: 0.4 } : 0.4,
        pushes: fixed ? { ...STAGE_START, offset: 0.65 } : 0.25,
        flies: fixed ? { ...STAGE_START, offset: 1.05 } : 0.4,
        share: 0.5, dwell: 0.05, lasts: fixed ? { ...STAGE_START, offset: 1.55 } : 0.5,
        meets: [{ a: onPart("one", "flank0"), b: onPart("two", "flank1"), hold: OPEN }],
      })],
    });
    const controls = jumpEvidence(played, "bumps", apart);
    const issues = errors.map(({ kind, path, reason }) => ({ kind, path, reason }));
    assert.deepEqual({ issues, failures: controls.failures }, { issues: [], failures: [] }, JSON.stringify({
      apart, fixed, issues, controls, trace: errors.length ? traceActFailure(played) : undefined,
      sides: errors.length ? flightSides(played, "bumps") : undefined,
    }));
    assertSeconds(played, "bumps", { low: 0.4, leave: 0.65, contact: 0.85, parts: 0.9, land: 1.05, end: 1.55 }, assertFlight(played, 0.5));
    for (const [body, flank] of [["one", "flank0"], ["two", "flank1"]] as const)
      assertJoined(played, body, [null, flank], ["low", "leave", "contact", "parts", "land", "end"].map((name) => `bumps/${name}`));
    for (const second of [0.85, 0.9]) {
      assertNear(distanceOf(played.frame("one", "flank0", second, "left").position, played.frame("two", "flank1", second, "left").position), 0, `flank at flank at ${second}`);
      assert.ok(played.frame("one", null, second).position.y > height + 0.1, `they are in the air at ${second}`);
    }
    for (const [id, x] of [["one", 0], ["two", apart]] as const) walkerHips(4).forEach((hip, leg): void => {
      for (const second of [1.05, 1.5]) assertNear(distanceOf(played.frame(id, `foot${leg}`, second).position, { x: x + hip.x, y: 0, z: hip.z }), 0, `foot ${leg} of ${id} at ${second}`);
    });
  }

  test("a body walks through while a joint makes it narrow and an end moves something aside", (): void => {
    const { steps, seconds: last } = walkerSteps({ legs: 4, height: 0.52, speed: 0.24, passes: 1 });
    const drawn = drawActs({
      seconds: last,
      bodies: [
        placeBox({ id: "ground", half: { x: 5, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }), placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0.24 }), member,
        placeReacher({ id: "arm", length: 0.5, at: { x: 1.5, y: 0, z: 0 } }), box("crowd", { x: 1.5, y: 0.7, z: 0.6 }),
      ],
      statements: [AutoMovieMotionSocial.crowdNavigate({
        id: "goes", from: STAGE_START, steps, gaps: [{ a: { bodies: ["walker"] }, b: { bodies: ["crowd"] }, margin: 0.1 }],
        shows: [{ begins: 0.2, bends: bend(-30), arrives: 0.4, lasts: 0.3 }], parts: [{ begins: 0.5, a: onPart("crowd", "top"), b: tip("arm"), hold: OPEN, arrives: 0.6, lasts: 0.3 }],
      })],
    });
    checkLanding(drawn, 1);
    const { played } = drawn;
    assertNear(played.second("goes/end"), last, "it ends with the steps");
    const beats = ["showsFrom0", "partsFrom0", "shows0/arrival", "shows0/end", "parts0/contact", "parts0/end"].map((name) => "goes/way/" + name);
    assertEventOrder(played, beats);
    for (const [i, time] of [0.2, 0.5, 0.6, 0.9, 1.1, 1.4].entries()) {
      assertNear(played.second(beats[i]!), time, beats[i]!);
      for (const side of ["left", "right"] as const)
        assertNear(played.frame("walker", null, time, side).position.z, 0.24 * time, `moving trunk at ${time} from the ${side}`, 0.003);
    }
    assertJoined(played, "walker", [null], beats);
    for (const body of ["arm", "member"]) assertActJoins(played, body, [null, "tip"], beats);
    for (const second of [0, 0.8, 1.6]) assertNear(played.frame("walker", null, second).position.z, 0.24 * second, `trunk at ${second}`, 0.003);
    assertNear(played.value("member", "bend", 0.2), -80, "it is wide before", 0.01);
    for (const second of [0.6, 0.9]) assertNear(played.value("member", "bend", second), -30, `it is narrow at ${second}`, 0.51);
    assertAt(played, "arm", { x: 1.5, y: 0.75, z: 0.6 }, [1.1, 1.25, 1.4]);
  });

  test("each part turns at its own time, and all follow to the end", (): void => {
    const played = playActs({
      seconds: 2.2, bodies: [placeReacher({ id: "eyes", length: 0.4, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "head", length: 0.4, at: { x: 1, y: 0, z: 0 } }), box("speaker", { x: 0.5, y: 1, z: 2 })],
      statements: [AutoMovieMotionSocial.turnToSpeaker({
        id: "turns", from: STAGE_START, pivot: null, lasts: 0.6,
        looks: [{ ...attends("eyes", "speaker"), begins: 0, arrives: 0.4 }, { ...attends("head", "speaker"), begins: 0.5, arrives: 0.7 }],
      })],
    });
    assertSeconds(played, "turns", { faced: 1.2, end: 1.8 });
    for (const second of [0.4, 1.2, 1.8]) assert.ok(missOf(played, "eyes", "speaker", second) <= 2.5, `eyes at ${second}`);
    for (const second of [1.2, 1.8]) assert.ok(missOf(played, "head", "speaker", second) <= 2.5, `head at ${second}`);
    assertAt(played, "head", played.frame("head", "tip", 0).position, [0.3, 0.5]);
    for (const body of ["eyes", "head"]) assertActJoins(played, body, [null, "tip"], ["turns/faced", "turns/end"]);
  });

  test("a look goes away and comes back, and something shows with it", (): void => {
    const take = (target: string, arrives: number, stays: number, shows: AutoMovieMotionSocial.IDoubleTake.ITake["shows"]) => ({ looks: [attends("eyes", target)] as const, arrives, stays, shows });
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "eyes", length: 0.4, at: { x: 0, y: 0, z: 0 } }), member, box("sight", { x: 0.6, y: 1, z: 2 }), box("away", { x: -0.6, y: 1, z: 2 })],
      statements: [AutoMovieMotionSocial.doubleTake({ id: "looks", from: STAGE_START, takes: [take("sight", 0.5, 0.3, null), take("away", 0.5, 0.4, null), take("sight", 0.3, 0.6, { bends: bend(-30), arrives: 0.2 })] })],
    });
    assertSeconds(played, "looks", { arrival0: 0.5, leaves0: 0.8, arrival1: 1.3, leaves1: 1.7, arrival2: 2, end: 2.6, leaves2: 2.6 });
    for (const [target, seconds] of [["sight", [0.5, 0.7]], ["away", [1.3, 1.6]], ["sight", [2, 2.5]]] as const)
      for (const second of seconds) assert.ok(missOf(played, "eyes", target, second) <= 2.5, `${target} at ${second}`);
    assertNear(played.value("member", "bend", 1.7), -80, "nothing shows before", 0.01);
    for (const second of [1.9, 2.5]) assertNear(played.value("member", "bend", second), -30, `it shows at ${second}`, 0.51);
    for (const body of ["eyes", "member"]) assertActJoins(played, body, [null, "tip"], [0, 1, 2].flatMap((take) => [`looks/arrival${take}`, `looks/leaves${take}`]));
  });

  test.each([false, true])("a frame comes out, stays while something looks and rests, and goes back, balanced %s", (weighted): void => {
    const base = weighted ? armBase("peeks", "face") : null;
    const face = placeReacher({ id: "face", length: 0.5, at: { x: 0, y: 0, z: 0 } });
    const played = playActs({
      seconds: 2.5,
      bodies: [
        ...(base ? [base.mount(face), base.floor] : [face]), placeReacher({ id: "eyes", length: 0.4, at: { x: 1, y: 0, z: 0 } }), placeReacher({ id: "hand", length: 0.5, at: { x: -1, y: 0, z: 0 } }),
        box("sight", { x: 1.3, y: 1, z: 2 }), box("edge", { x: -1, y: 0.7, z: 0.6 }),
      ],
      statements: [AutoMovieMotionSocial.peek({
        id: "peeks", from: STAGE_START, leans: place("face", MEETS, 0.8), looks: [attends("eyes", "sight")], rests: [{ a: onPart("edge", "top"), b: tip("hand"), hold: OPEN }],
        stays: 0.7, returns: [place("face", BACK, 0.4)], stance: { bearings: base ? [base.bearing] : [], balanced: base?.balanced ?? [] },
      })],
    });
    base?.check(played);
    assertSeconds(played, "peeks", { out: 0.8, leaves: 1.5, end: 1.9 });
    assertAt(played, "face", MEETS, [0.8, 1.2, 1.5]);
    assertAt(played, "hand", { x: -1, y: 0.75, z: 0.6 }, [0.8, 1.5]);
    for (const second of [0.8, 1.5]) assert.ok(missOf(played, "eyes", "sight", second) <= 2.5, `eyes at ${second}`);
    assertAt(played, "face", BACK, [1.9]);
    for (const body of ["face", "eyes", "hand"]) assertActJoins(played, body, [null, "tip"], ["peeks/out", "peeks/leaves", "peeks/end"]);
  });

  test.each(["still", "both", "reversed", "leading", "following"])("a clasp without a grasp keeps both tips together with %s shake targets", (kind): void => {
    const frames: readonly [ReturnType<typeof tip>, ...ReturnType<typeof tip>[]] = kind === "leading" ? [tip("a")]
      : kind === "following" ? [tip("b")]
        : kind === "reversed" ? [tip("b"), tip("a")] : [tip("a"), tip("b")];
    const { played, errors } = drawActs({
      seconds: 3, bodies: [...pair("a", "b"), ...pair("c", "d", 1)],
      statements: [AutoMovieMotionSocial.pinkyPromise({
        id: "hooks", from: STAGE_START, arrives: 0.8, receives: UNSTATED,
        bearings: [], balanced: [], offers: place("a", MEETS, 0.8),
        hook: {
          clasp: clasp("a", "b"), closes: [], loads: 0.1,
          shake: kind === "still" ? null : { frames, along: { x: 0, y: 1, z: 0 }, amplitude: 0.02, period: 0.4, lasts: 0.4, ramp: 0.1 },
        },
        stamp: { a: tip("c"), b: tip("d"), hold: OPEN }, stamps: 0.3, presses: 0.2,
        returns: [place("a", BACK, 0.4)],
      })],
    });
    const readings = [0.9, 1, 1.1, 1.2, 1.3].flatMap((second) => (["left", "right"] as const).map((side) => {
      const a = played.frame("a", "tip", second, side).position;
      const b = played.frame("b", "tip", second, side).position;
      return {
        second, side, a, b, gap: distanceOf(a, b),
        joints: ["a", "b"].map((id) => ["turn", "lift", "bend"].map((of) => played.value(id, of, second, undefined, side))),
      };
    }));
    const evidence: string = JSON.stringify({ kind, readings });
    assert.deepEqual(errors, [], evidence);
    for (const { gap, second, a } of readings) {
      assertNear(gap, 0, evidence);
      if (kind === "both" || kind === "reversed" || kind === "still") {
        const offset: number = kind === "still" ? 0 : second === 1 ? 0.02 : second === 1.2 ? -0.02 : 0;
        assertNear(a.y, MEETS.y + offset, evidence, 0.005);
      }
    }
  });

  test.each([false, true])("pinkyPromise covers shake, non-empty closes, bearings/balanced, and join continuity, weighted base %s", (weighted): void => {
    const base = weighted ? armBase("promises") : null;
    // A finger hooks from a little more than the thickness of what it closes on. Bent by -68 degrees this bar is 0.05 m
    // away from the other one, which is 0.04 m thick.
    const finger = placeReacher({ id: "finger", length: 0.4, at: { x: 0.6, y: 0.35, z: 0.6 }, facing: -90, values: { lift: 40, bend: -68 } });
    const played = playActs({
      seconds: 3, bodies: [...pair("one", "two").map((arm) => base && arm.id === "one" ? base.mount(arm) : arm), ...pair("thumb", "other", 1), finger, ...(base ? [base.floor] : [])],
      statements: [AutoMovieMotionSocial.pinkyPromise({
        id: "promises", from: STAGE_START, arrives: 0.8, receives: UNSTATED,
        bearings: base ? [base.bearing] : [{ type: "stays", end: onPart("one"), on: worldAt({ x: 0, y: 0, z: 0 }) }], balanced: base?.balanced ?? [],
        offers: place("one", MEETS, 0.8),
        hook: {
          clasp: clasp("one", "two"),
          closes: [{
            on: { bodies: ["two"] }, depth: 0, opens: [{ coordinate: { body: "finger", of: "bend" }, value: -68 }],
            members: [{ solid: { body: "finger", part: "far" }, by: [{ body: "finger", of: "bend" }], later: 0, spread: 0.5 }],
            parts: null,
          }],
          loads: 0.1,
          shake: { frames: [tip("one"), tip("two")], along: { x: 0, y: 1, z: 0 }, amplitude: 0.02, period: 0.4, lasts: 0.4, ramp: 0.1 },
        },
        stamp: { a: tip("thumb"), b: tip("other"), hold: OPEN }, stamps: 0.3, presses: 0.2,
        returns: [place("one", BACK, 0.4)],
      })],
    });
    assertRootBearing(played, "promises", "one", 0);
    base?.check(played);
    assertSeconds(played, "promises", { contact: 0.8, stamped: 1.6, leaves: 1.8, end: 2.2 });
    const shake = [0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.6, 1.8].map((second) => ({
      second,
      one: played.frame("one", "tip", second).position,
      two: played.frame("two", "tip", second).position,
    }));
    assertNear(played.frame("one", "tip", 1.0).position.y, MEETS.y + 0.02, `shake peaks ${JSON.stringify(shake)}`, 0.005);
    assertAt(played, "one", MEETS, [0.8, 0.9, 1.3, 1.6, 1.8]);
    assertTogether(played, "one", "two", shake.map(({ second }) => second));
    assertNear(played.frame("one", "tip", 1.2).position.y, MEETS.y - 0.02, "shake trough", 0.005);
    for (const join of [0.8, 1.6, 1.8]) {
      assertNear(distanceOf(played.frame("one", "tip", join, "left").position, played.frame("one", "tip", join).position), 0, `join continuity at ${join}`, 0.005);
    }
  });

  test("rockPaperScissors covers returns, stance bearings, and two unequal signs", (): void => {
    const low: IAutoMovieVector3 = { x: 0.4, y: 0.7, z: 0.6 };
    const high: IAutoMovieVector3 = { ...low, y: 0.9 };
    const at = (id: string, target: IAutoMovieVector3, share: number) => ({ end: tip(id), target: worldAt(target), share, sets: null });
    const left = (target: IAutoMovieVector3): IAutoMovieVector3 => ({ ...target, x: -target.x });
    const played = playActs({
      seconds: 3,
      bodies: [
        placeReacher({ id: "one", length: 0.5, at: { x: 0.4, y: 0, z: 0 } }),
        placeReacher({ id: "two", length: 0.5, at: { x: -0.4, y: 0, z: 0 } }),
        member,
        placeReacher({ id: "signTwo", length: 0.3, at: { x: -3, y: 0, z: 0 } }),
      ],
      statements: [AutoMovieMotionSocial.rockPaperScissors({
        id: "plays", from: STAGE_START,
        stance: { bearings: [{ type: "stays", end: onPart("one"), on: worldAt({ x: 0.4, y: 0, z: 0 }) }], balanced: [] },
        signs: [{ coordinate: { body: "member", of: "bend" }, value: -25 }, { coordinate: { body: "signTwo", of: "bend" }, value: -60 }],
        opens: 0.3, stays: 0.4,
        returns: [place("one", { x: 0.4, y: 0.85, z: 0.45 }, 0.4)],
        pumps: { period: { least: 0.5, most: 0.5 }, count: 2, touches: [], places: [at("one", high, 0.5), at("two", left(high), 0.5), at("one", low, 1), at("two", left(low), 1)] },
        places: [{ end: tip("one"), target: worldAt(low), stance: UNSTATED }, { end: tip("two"), target: worldAt(left(low)), stance: UNSTATED }],
      })],
    });
    assertSeconds(played, "plays", { thrown: 1, shown: 1.3, leaves: 1.7, end: 2.1 });
    assertRootBearing(played, "plays", "one", 0.4);
    assertNear(played.value("member", "bend", 1.5), -25, "first unequal sign", 0.6);
    assertNear(played.value("signTwo", "bend", 1.5), -60, "second unequal sign", 0.6);
    assertAt(played, "one", { x: 0.4, y: 0.85, z: 0.45 }, [2.1]);
  });

  test("a beat closes on its partner while another end takes a pose, and nothing jumps where it parts", (): void => {
    // Each tip begins on its own side, and the open jaw looks away from the other arm. Both arms reach halfway, where
    // both bars are level enough for the jaw to stand beside the other bar and not below it, so neither leads.
    const apart = { turn: 20, lift: 55, bend: -110 };
    const jaw = { body: "palm", of: "jaw" };
    const played = playActs({
      seconds: 2.6,
      bodies: [
        placeJawedReacher({ id: "palm", length: 0.45, at: { x: 0, y: 0, z: 0 }, values: apart }),
        placeReacher({ id: "palms", length: 0.45, at: { x: 0, y: 0, z: 1.7 }, facing: 180, values: apart }),
        ...pair("fist", "fists", 1),
      ],
      statements: [AutoMovieMotionSocial.secretHandshake({
        id: "greets", from: STAGE_START, stance: { bearings: [], balanced: [] },
        beats: [
          {
            meets: [{
              grip: { a: tip("palm"), b: tip("palms"), hold: OPEN },
              closes: {
                on: { bodies: ["palms"] }, depth: 0.001, opens: [{ coordinate: jaw, value: 0.1 }], parts: null,
                members: [{ solid: { body: "palm", part: "jaw" }, by: [jaw], later: 0, spread: 0.001 }],
              },
            }],
            arrives: 0.8, loads: 0.2, stays: 0.4, draws: [],
            pose: { root: null, named: [], joints: [{ body: "fist", ramp: 0.2, pace: { type: "keyed" }, keys: [{ before: 0, values: [{ of: "turn", value: 15 }] }] }], free: [] },
          },
          { meets: [{ grip: clasp("fist", "fists"), closes: null }], arrives: 0.5, loads: 0.15, stays: 0.3, draws: [], pose: UNSTATED },
        ],
        returns: [],
      })],
    });
    assertSeconds(played, "greets", { contact0: 0.8, leaves0: 1.2, contact1: 1.7, end: 2, leaves1: 2 });
    assertNear(played.value("fist", "turn", 0.8), 15, "beat 0 pose applied", 1);
    assertTogether(played, "palm", "palms", [0.8, 1, 1.2]);
    const closed = readClosingGap(played, "palm", ["jaw"], "palms")(1, 1.2, 12);
    for (const { least } of [closed.first, closed.last]) assertNear(least, 0, () => `the jaw touches the partner ${JSON.stringify(closed)}`, 0.002);
    assertNear(distanceOf(played.frame("palm", "tip", 1.2, "left").position, played.frame("palm", "tip", 1.2).position), 0, "continuity between contacts", 0.005);
  });

  test("opposite turns keep each jumper's own frame from takeoff through landing", () => {
    const axis = { x: 0, y: 1, z: 0 };
    const jump = (body: string, count: number): AutoMovieMotionSocial.IChestBump.IJump => {
      const feet = walkerHips(2).map((hip, i) => ({
        a: worldAt({ ...hip, x: hip.x + 0.15 * count }), b: onPart(body, "foot" + i),
      }));
      return {
        leaves: feet, lands: feet, low: UNSTATED, air: UNSTATED,
        turns: { frame: onPart(body), in: { type: "world" }, axis, count, hold: { turnY: { type: "held", value: 0 } } },
      };
    };
    const act = AutoMovieMotionSocial.chestBump({
      id: "turn", from: STAGE_START, jumps: [jump("left", -1), jump("right", 1)],
      crouches: 0.4, pushes: 0.25, flies: 0.4, share: 0.5, dwell: 0.05, lasts: 0.5,
      meets: [{ a: onPart("left", "flank1"), b: onPart("right", "flank0"), hold: OPEN }],
    });
    for (const [i, body] of ["left", "right"].entries()) {
      const { aim, when, approach } = findStatement(act, "way/jumps" + i + "/way/turns", "goal");
      assert.ok(aim.type === "frame");
      assert.deepEqual(aim.frame, onPart(body));
      assert.deepEqual(aim.turns, { axis, count: i === 0 ? -1 : 1 });
      assert.deepEqual(aim.hold?.turnY, { type: "held", value: 0 });
      assert.deepEqual(approach, { from: { type: "instant", id: "@Passage/leave" } });
      assert.deepEqual(when, { type: "moment", at: { type: "instant", id: "@Passage/land" } });
    }
  });

  test("only the selected jumper turns while both share the flight and meeting clock", () => {
    const departure = { type: "instant", id: "cue" } as const;
    const left = { a: onPart("runway", "first"), b: onPart("a", "foot") };
    const right = { a: onPart("runway", "second"), b: onPart("b", "paw") };
    const target = { a: onPart("a", "elbow"), b: onPart("b", "shoulder"), hold: OPEN };
    const rotation = { frame: onPart("b"), in: onPart("runway"), axis: { x: 0, y: 1, z: 0 }, count: -1, hold: OPEN };
    const social = (id: string) => ({ type: "instant", id: "@Social/" + id });
    const passage = (id: string) => ({ type: "instant", id: "@Passage/" + id });
    const contact = (id: string) => ({ type: "instant", id: "@Contact/" + id });
    const make = (turn: boolean, lasts: number | null, dwell: number) => assertCutDeclaration(AutoMovieMotionSocial.chestBump, {
      id: "meet", from: STAGE_START, crouches: 0.3, pushes: departure, flies: 0.4, share: 0.375, dwell, lasts,
      jumps: [
        { leaves: [left], lands: [left], turns: null, low: UNSTATED, air: UNSTATED },
        { leaves: [right], lands: [right], turns: turn ? rotation : null, low: UNSTATED, air: UNSTATED },
      ],
      meets: [target],
    });
    for (const lasts of [0.5, null]) {
      const group = make(true, lasts, 0.05);
      const plain = make(false, lasts, 0.05);
      const longer = make(true, lasts, 0.1);
      assert.deepEqual(findStatement(group, "leave", "instant").bounds, [
        { after: social("low"), least: 0 }, { after: departure, least: 0, most: 0 },
      ]);
      assert.deepEqual(findStatement(group, "contact", "instant").bounds, [{
        after: { type: "between", from: social("leave"), to: social("land"), share: 0.375 }, least: 0, most: 0,
      }]);
      for (const [one, seconds] of [[group, 0.05], [longer, 0.1]] as const)
        assert.deepEqual(findStatement(one, "parts", "instant").bounds, [{ after: social("contact"), least: seconds, most: seconds }]);
      const rest = (one: typeof group) => one.statements.filter(({ id }) => id !== "parts");
      assert.deepEqual(rest(longer), rest(group));
      assert.deepEqual(findStatement(plain, "way/jumps0", "group"), findStatement(group, "way/jumps0", "group"));
      const meet = findStatement(group, "way/meets0", "group");
      assert.deepEqual(meet, findStatement(plain, "way/meets0", "group"));
      const relation = findStatement(meet, "way/holds", "relation");
      assert.deepEqual(relation.a, target.a);
      assert.deepEqual(relation.b, facing(target.b));
      assert.deepEqual(relation.hold, OPEN);
      assert.deepEqual(relation.during, { type: "interval", from: contact("contact"), to: contact("end") });
      for (const [name, parent] of [["begin", "leave"], ["contact", "contact"], ["end", "parts"]] as const)
        assert.deepEqual(findStatement(meet, name, "instant").bounds?.at(-1), { after: social(parent), least: 0, most: 0 });
      for (const [index, foot] of [left, right].entries()) {
        const jump = findStatement(group, "way/jumps" + index, "group");
        for (const name of ["begin", "low", "leave", "land", ...(lasts === null ? [] : ["end"])])
          assert.deepEqual(findStatement(jump, name, "instant").bounds?.at(-1), { after: social(name), least: 0, most: 0 });
        assert.equal(jump.statements.some(({ id }) => id === "end"), lasts !== null);
        const way = findStatement(jump, "way", "group");
        const unturned = findStatement(plain, "way/jumps" + index + "/way", "group");
        assert.deepEqual(way.statements.filter(({ id }) => id !== "turns"), unturned.statements);
        assert.equal(way.statements.filter(({ id }) => id === "turns").length, index);
        const leaves = findStatement(way, "leaves0", "relation");
        const lands = findStatement(way, "lands0", "relation");
        assert.deepEqual([leaves.a, lands.a, leaves.b, lands.b], [foot.a, foot.a, facing(foot.b), facing(foot.b)]);
        assert.deepEqual(leaves.during, { type: "interval", from: passage("begin"), to: passage("leave") });
        assert.deepEqual(lands.during, { type: "interval", from: passage("land"), to: lasts === null ? null : passage("end") });
        assert.deepEqual(lands.begin?.approach?.from, passage("leave"));
      }
      const turn = findStatement(group, "way/jumps1/way/turns", "goal").aim;
      assert.ok(turn.type === "frame");
      assert.deepEqual(turn.in, rotation.in);
      assert.deepEqual(turn.turns, { axis: rotation.axis, count: -1 });
    }
  });

  test("opposite airborne turns bring two extended tips together at the apex", () => {
    // Each tip is 0.36 m from the spin axis. The two tips move together at the apex.
    // At either end of the 5 ms touch the 2.25 degree turn leaves a 0.56 mm gap.
    const bodies = (["left", "right"] as const).map((id) => placeWalker({
      id, legs: 2, x: id === "left" ? -0.36 : 0.36, height: 0.52, speed: 0,
      isSlender: true, sole: { x: 0.11, z: 0.06 },
    }));
    const jump = (id: string, x: number, count: number): AutoMovieMotionSocial.IChestBump.IJump => {
      const feet = walkerHips(2).map((hip, i) => ({
        a: shifted(onPart("ground", "top"), { x: x + hip.x }), b: onPart(id, "foot" + i),
      }));
      return {
        leaves: feet, lands: feet, air: UNSTATED,
        low: { ...UNSTATED, root: { frame: onPart(id), in: { type: "world" }, place: { x, y: 0.42, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } } },
        turns: { frame: onPart(id), in: { type: "world" }, axis: { x: 0, y: 1, z: 0 }, count, hold: { turnY: { type: "held", value: 0 } } },
      };
    };
    const props: AutoMovieMotionSocial.IChestBump = {
      id: "turn", from: STAGE_START, jumps: [jump("left", -0.36, -1), jump("right", 0.36, 1)],
      crouches: 0.3, pushes: 0.2, flies: 0.4, share: 0.49375, dwell: 0.005, lasts: 0.5,
      meets: [{ a: shifted(onPart("left", "flank1"), { y: 0.26 }), b: shifted(onPart("right", "flank0"), { y: 0.26 }), hold: OPEN }],
    };
    const stage = { seconds: 1.5, bodies: [GROUND, ...bodies] };
    const played = playActs({ ...stage, statements: [AutoMovieMotionSocial.chestBump(props)] });
    assertSeconds(played, "turn", { low: 0.3, leave: 0.5, contact: 0.6975, parts: 0.7025, land: 0.9, end: 1.4 });
    const feet = (prefix: string) => [0, 1].flatMap((i) => [0, 1].map((j) => "turn/way/jumps" + i + "/way/" + prefix + j));
    const meeting = ["turn/way/meets0/way/holds"];
    for (const [name, before, after] of [
      ["leave", feet("leaves"), []], ["contact", [], meeting], ["parts", meeting, []], ["land", [], feet("lands")],
    ] as const) {
      assertRelationChange(played, played.second("turn/" + name), before, after);
    }
    for (const [id, sign] of [["left", -1], ["right", 1]] as const) {
      assertActJoins(played, id, [null, "foot0", "foot1"], ["low", "leave", "contact", "parts", "land"].map((name) => "turn/" + name));
      for (const [quarter, second] of [0.5, 0.6, 0.7, 0.8, 0.9].entries()) {
        const q = played.frame(id, null, second).rotation;
        const expected = rotatedBy("y", sign * quarter * 90);
        assertNear(AutoMovieGeometryQuaternion.angle(q, expected), 0, id + " yaw at " + second, Math.PI / 360);
      }
      for (const [i, x] of [0.1, -0.1].entries())
        assertNear(distanceOf(played.frame(id, "foot" + i, 0.9).position, { x: sign * 0.36 + x, y: 0, z: 0 }), 0, id + " lands");
    }
    const checkTips = (play: IPlayedActs, second: number, side: "left" | "right") => {
      const end = (id: string, flank: string) => {
        const { position, rotation } = play.frame(id, flank, second, side);
        return AutoMovieGeometryVector3.add(position, AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0.26, z: 0 }));
      };
      assertNear(distanceOf(end("left", "flank1"), end("right", "flank0")), 0, "tips at " + second + " from the " + side);
    };
    for (const second of [0.6975, 0.69875, 0.7, 0.70125, 0.7025]) checkTips(played, second, "right");

    // At the apex the vertical speed vanishes. The trunks are still spinning in opposite directions.
    const cut = playActs({
      ...stage,
      statements: [
        { type: "instant", id: "cut", at: { type: "second", second: 0.7 } },
        AutoMovieMotionSocial.chestBump({ ...props, until: { type: "instant", id: "cut" } }),
      ],
    });
    assertCutParity(played, cut, "turn", 0.7);
    for (const play of [played, cut]) {
      for (const jump of ["jumps0", "jumps1"])
        assertSeconds(play, "turn/way/" + jump, { begin: 0, low: 0.3, leave: 0.5, air: 0.6975, land: 0.9, end: 1.4 });
      assertSeconds(play, "turn/way/meets0", { begin: 0.5, contact: 0.6975, end: 0.7025 });
    }
    assertRelationChange(played, 0.7, meeting, meeting);
    assertRelationChange(cut, 0.7, meeting, []);
    assertRelationChange(cut, cut.second("turn/leave"), feet("leaves"), []);
    assertRelationChange(cut, cut.second("turn/contact"), [], meeting);
    assertRelationChange(cut, cut.second("turn/parts"), [], []);
    assertRelationChange(cut, cut.second("turn/land"), [], []);
    for (const second of [0.6975, 0.69875, 0.7]) checkTips(cut, second, "left");
    for (const [id, sign] of [["left", -1], ["right", 1]] as const) {
      assertActJoins(cut, id, [null, "foot0", "foot1", sign < 0 ? "flank1" : "flank0"],
        ["turn/low", "turn/leave", "turn/contact", "cut"]);
      const index = cut.motion.bodies.findIndex((body) => body.id === id);
      const yawRate = (side: "left" | "right") => {
        const pose = cut.reader.read({ second: 0.7, side, rates: true }).bodies[index];
        assert.ok(pose?.type === "present" && pose.velocities);
        const rotation = cut.frame(id, null, 0.7, side).rotation;
        assertNear(AutoMovieGeometryQuaternion.angle(rotation, rotatedBy("y", sign * 180)), 0, id + " at the cut", Math.PI / 360);
        return pose.velocities[4]!;
      };
      const before = yawRate("left");
      assert.ok(before * sign > 0, id + " is still turning at the cut");
      assertNear(yawRate("right"), before, id + " continues turning through release", 0.5);
    }
  });

  test("chestBump covers alternate share, turns, lasts: null, and multiple meetings", (): void => {
    const [height, apart] = [0.52, 0.3];
    // The two torsos meet along the flank, both at its middle and 10 cm ahead of it.
    const ahead = (id: string, flank: string) => ({
      type: "offset" as const, from: onPart(id, flank), by: { position: { x: 0, y: 0, z: 0.1 }, rotation: LEVEL },
    });
    const jump = (id: string, x: number): AutoMovieMotionSocial.IChestBump.IJump => {
      const feet = walkerHips(4).map((hip, leg) => ({ a: { type: "offset" as const, from: onPart("ground", "top"), by: { position: { x: x + hip.x, y: 0, z: hip.z }, rotation: LEVEL } }, b: onPart(id, `foot${leg}`) }));
      return {
        leaves: feet, lands: feet,
        turns: { frame: onPart(id), in: { type: "world" }, axis: { x: 0, y: 1, z: 0 }, count: 0, hold: { turnY: { type: "held", value: 0 } } },
        air: UNSTATED, low: { ...UNSTATED, root: { frame: onPart(id), in: { type: "world" }, place: { x, y: 0.4, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } } },
      };
    };
    const played = playActs({
      seconds: 1.6,
      bodies: [
        placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }),
        placeWalker({ id: "one", legs: 4, height, speed: 0 }), placeWalker({ id: "two", legs: 4, height, speed: 0, x: apart }),
      ],
      statements: [AutoMovieMotionSocial.chestBump({
        id: "bumps", from: STAGE_START, jumps: [jump("one", 0), jump("two", apart)], crouches: 0.3, pushes: 0.2, flies: 0.4, share: 0.4, dwell: 0.05, lasts: null,
        meets: [
          { a: onPart("one", "flank0"), b: onPart("two", "flank1"), hold: OPEN },
          { a: ahead("one", "flank0"), b: ahead("two", "flank1"), hold: OPEN },
        ],
      })],
    }, (read) => JSON.stringify(flightSides(read, "bumps")));
    assertNear(played.second("bumps/contact"), 0.5 + 0.4 * 0.4, `share 0.4 shifts contact moment ${assertFlight(played, 0.4)}`);
    assertNear(distanceOf(played.frame("one", "flank0", 0.66, "left").position, played.frame("two", "flank1", 0.66, "left").position), 0, "multi-meet contact");
    for (const second of [0.66, 0.685, 0.71]) {
      const forward = (body: string, site: string) => {
        const { position, rotation } = played.frame(body, site, second);
        return AutoMovieGeometryVector3.add(position, AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 0.1 }));
      };
      assertNear(distanceOf(forward("one", "flank0"), forward("two", "flank1")), 0, "second meeting at " + second);
    }
  });

  test.each([1, 2])("an isolated crowd path keeps its end velocity after %s passes", (passes): void => {
    const speed = 0.24;
    const { steps, seconds } = walkerSteps({ legs: 4, height: 0.52, speed, passes });
    const { played, errors } = drawActs({
      seconds,
      bodies: [
        placeBox({ id: "ground", half: { x: 5, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }),
        placeWalker({ id: "walker", legs: 4, height: 0.52, speed }),
      ],
      statements: [AutoMovieMotionSocial.crowdNavigate({ id: "lane", from: STAGE_START, steps, gaps: [], shows: [], parts: [] })],
    });
    checkLanding({ played, errors }, passes);
    const finish = played.second("lane/end");
    const index = played.motion.bodies.findIndex(({ id }) => id === "walker");
    const state = played.reader.read({ second: finish, side: "left", rates: true }).bodies[index];
    assert.ok(state?.type === "present" && state.velocities);
    assertNear(state.velocities[2]!, speed, "the trunk still travels at the stated speed");
    const trace = [finish, seconds].map((second) => ({
      second, left: played.frame("walker", null, second, "left").position.z, right: played.frame("walker", null, second).position.z,
    }));
    const evidence = JSON.stringify({
      finish, seconds, trace, errors: errors.map(({ reason }) => reason), limits: errors.length ? traceActFailure(played) : undefined,
    });
    assert.deepEqual(errors, [], evidence);
    assertNear(finish, seconds, evidence);
    for (const { left, right } of trace) {
      assertNear(left, speed * seconds, evidence);
      assertNear(right, speed * seconds, evidence);
    }
  });

  test.each([false, true])("an additional post changes no landing with a distant gap requested %s", (clear): void => {
    const { steps, seconds } = walkerSteps({ legs: 4, height: 0.52, speed: 0.24, passes: 1 });
    const drawn = drawActs({
      seconds,
      bodies: [
        placeBox({ id: "ground", half: { x: 5, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }),
        placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0.24 }),
        box("post", { x: 1.5, y: 0.52, z: 0.3 }),
      ],
      statements: [AutoMovieMotionSocial.crowdNavigate({
        id: "lane", from: STAGE_START, steps, shows: [], parts: [],
        gaps: clear ? [{ a: { bodies: ["walker"] }, b: { bodies: ["post"] }, margin: 0.12, yields: "a" }] : [],
      })],
    });
    checkLanding(drawn, 1);
    assertNear(drawn.played.second("lane/end"), seconds, "one pass");
  });

  test("crowdNavigate asserts gap clearance and plays without shows or parts", (): void => {
    const { steps, seconds: last } = walkerSteps({ legs: 4, height: 0.52, speed: 0.24, passes: 1 });
    const drawn = drawActs({
      seconds: last,
      bodies: [
        placeBox({ id: "ground", half: { x: 5, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }),
        placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0.24 }),
        box("post", { x: 0.45, y: 0.52, z: 0.3 }),
      ],
      statements: [AutoMovieMotionSocial.crowdNavigate({
        id: "goes", from: STAGE_START, steps,
        gaps: [{ a: { bodies: ["walker"] }, b: { bodies: ["post"] }, margin: 0.12, yields: "a" }],
        shows: [], parts: [],
      })],
    });
    const { played } = drawn;
    const links = ["trunk", ...walkerHips(4).flatMap((_, i) => [`thigh${i}`, `shank${i}`])];
    const closest = readClosingGap(played, "walker", links, "post")(0.2, 1.4, 2).shown;
    assert.ok(closest.shown.least >= 0.12, JSON.stringify(closest));
    checkLanding(drawn, 1);
    assertNear(played.second("goes/end"), last, "ends with steps without shows or parts");
    for (const second of [0.2, 0.8, 1.4]) {
      assert.ok(distanceOf(played.frame("walker", null, second).position, played.frame("post", null, second).position) >= 0.12, `gap kept at ${second}`);
    }
  });

  test("crowdNavigate changes the surface gap and the arm that yields independently", () => {
    // The arms sweep past each other, with just under 2 cm between their caps
    // when they point straight ahead. Only the wider lane needs a detour.
    const values = { turn: -40, lift: 20, bend: -40 };
    const bodies = [
      placeReacher({ id: "a", length: 0.5, at: { x: 0, y: 0, z: 0 }, values }),
      placeReacher({ id: "b", length: 0.5, at: { x: 0, y: 0, z: 1.9 }, facing: 180, values }),
      placeBox({ id: "foot", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, at: { x: 3, y: 0.05, z: 0 } }),
    ];
    const target = reacherTip(0.5, { ...values, turn: 40 });
    const goals = { a: target, b: { ...target, x: -target.x, z: 1.9 - target.z } };
    const sides = ["a", "b"] as const;
    const reaches = sides.map((side) => AutoMovieMotionReach.bring({
      id: "sweep " + side, from: STAGE_START, end: tip(side), target: worldAt(goals[side]), arrives: 2, stance: UNSTATED,
    }));
    const sweep = (margin: number, yields: "a" | "b") => {
      const lane = AutoMovieMotionSocial.crowdNavigate({
        id: "lane", from: STAGE_START, shows: [], parts: [],
        steps: {
          ends: [{
            id: "stand", phase: 0, limb: null, hangs: false,
            contacts: [{ a: worldAt({ x: 3, y: 0, z: 0 }), b: onPart("foot", "bottom"), from: 0, to: 1 }],
          }],
          period: { least: 2, most: 2 }, count: 1, shift: null, balanced: [], beside: [], carrier: null,
        },
        gaps: [{ a: { bodies: ["a"] }, b: { bodies: ["b"] }, margin, yields }],
      });
      assert.deepEqual(findStatement(lane, "way/gaps0/way/clear", "meeting").law, { type: "clear", margin, yields });
      const played = playActs({ seconds: 2, bodies, statements: [lane, ...reaches] });
      for (const side of sides) assertAt(played, side, goals[side], [2]);
      const closest = readClosingGap(played, "a", ["near", "far"], "b")(0, 2, 40).shown;
      assert.ok(closest.shown.least >= margin, JSON.stringify({ margin, yields, closest }));
      return { played, closest };
    };
    const direct = sweep(0.01, "a");
    assert.ok(direct.closest.shown.least < 0.05, JSON.stringify(direct.closest));
    for (const yields of sides) {
      const { played } = sweep(0.05, yields);
      for (const side of sides) {
        const at = direct.closest.second;
        const change = distanceOf(played.frame(side, "tip", at).position, direct.played.frame(side, "tip", at).position);
        if (side === yields) assert.ok(change > 0.01, `${side} yielded by only ${change} m`);
        else assertNear(change, 0, `${side} kept its way`);
      }
    }
  });

  test.each(["whole", "before", "after"] as const)("a turn has support %s around the pivot interval", (support): void => {
    const pivots = walkerHips(4).map((hip, leg) => ({
      a: worldAt({ x: hip.x, y: 0, z: hip.z }), b: onPart("walker", `foot${leg}`),
    }));
    const [first, ...others] = pivots;
    assert.ok(first);
    const stand = (id: string, start: number, lasts: number | null) => AutoMovieMotionContact.bear({
      id, from: { ...STAGE_START, offset: start }, lasts, pose: UNSTATED, balanced: [], ends: [first, ...others],
    });
    const { played, errors } = drawActs({
      seconds: 1.8,
      bodies: [
        placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0 }),
        placeReacher({ id: "eyes", length: 0.4, at: { x: 2, y: 0, z: 0 } }),
        box("speaker", { x: 2.3, y: 1, z: 2 }),
      ],
      statements: [
        ...(support === "after" ? [] : [stand("wait", 0, 0.2)]),
        AutoMovieMotionSocial.turnToSpeaker({
          id: "turns", from: STAGE_START, lasts: 0.4,
          looks: [{ ...attends("eyes", "speaker"), begins: 0, arrives: 0.5 }],
          pivot: {
            begins: 0.2, arrives: 0.8, balanced: ["walker"], pivots,
            faces: { frame: onPart("walker"), in: { type: "world" }, facing: 12, spread: { distance: 0.01, angle: 0.5 } },
          },
        }),
        ...(support === "before" ? [] : [stand("stay", 1, null)]),
      ],
    });
    const faced = played.second("turns/faced");
    const roots = [0, 0.2, faced, 1.4].map((t) => ({ t, ...played.frame("walker", null, t, "left") }));
    const evidence = JSON.stringify({
      support, roots, errors: errors.map(({ reason }) => reason), trace: errors.length ? traceActFailure(played) : undefined,
    });
    // Without the stand before it nothing bears the walker until the pivot begins, and that is told.
    if (support === "after") {
      assert.ok(errors.some(({ reason }) => reason.includes("The limit `support` of")), evidence);
      return;
    }
    assert.deepEqual(errors, [], evidence);
    assertNear(faced, 1, evidence);
    const { y, w } = roots[2]!.rotation;
    const expected = rotatedBy("y", 12);
    const limit = rotatedBy("y", 0.6);
    assert.ok(Math.abs(y * expected.w - w * expected.y) <= limit.y, evidence);
  });

  test("turnToSpeaker covers pivot turn on bearing feet", (): void => {
    const pivots = walkerHips(4).map((hip, leg) => ({
      a: { type: "offset" as const, from: onPart("ground", "top"), by: { position: { x: hip.x, y: 0, z: hip.z }, rotation: LEVEL } }, b: onPart("walker", `foot${leg}`),
    }));
    const [first, ...others] = pivots;
    assert.ok(first);
    const stand = (id: string, start: number, lasts: number | null) => AutoMovieMotionContact.bear({
      id, from: { ...STAGE_START, offset: start }, lasts, pose: UNSTATED, balanced: [], ends: [first, ...others],
    });
    const played = playActs({
      seconds: 1.8,
      bodies: [
        placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 3 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }),
        placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0 }),
        placeReacher({ id: "eyes", length: 0.4, at: { x: 2, y: 0, z: 0 } }),
        box("speaker", { x: 2.3, y: 1, z: 2 }),
      ],
      statements: [
        // The pivots bear it only while it turns, so it stands on the same places before and after.
        stand("wait", 0, 0.2),
        AutoMovieMotionSocial.turnToSpeaker({
          id: "turns", from: STAGE_START, lasts: 0.4,
          looks: [{ ...attends("eyes", "speaker"), begins: 0, arrives: 0.5 }],
          pivot: {
            begins: 0.2, arrives: 0.8, balanced: ["walker"], pivots,
            faces: { frame: onPart("walker"), in: { type: "world" }, facing: 12, spread: { distance: 0.01, angle: 0.5 } },
          },
        }),
        stand("stay", 1, null),
      ],
    });
    assertNear(played.second("turns/faced"), 1.0, "faced waits for pivot arrival");
    assertSeconds(played, "turns", { "way/pivotsFrom": 0.2, faced: 1, end: 1.4 });
    const start = played.second("turns/way/pivotsFrom"), faced = played.second("turns/faced");
    const feet = ["foot0", "foot1", "foot2", "foot3"];
    const supports = (prefix: string) => feet.map((_, i) => prefix + i);
    const turning = supports("turns/way/pivots/way/pivot");
    assertRelationChange(played, start, supports("wait/way/bears"), turning);
    assertRelationChange(played, faced, turning, supports("stay/way/bears"));
    assertActJoins(played, "walker", [null, ...feet], ["turns/way/pivotsFrom", "turns/faced", "turns/end"]);
    const middle = (start + faced) / 2;
    assertRelationChange(played, middle, turning, turning);
    for (const side of ["left", "right"] as const) {
      assertNear(pivotOf(played.frame("walker", null, start, side).rotation), 0, "no early pivot", 0.5);
      const yaw = pivotOf(played.frame("walker", null, middle, side).rotation);
      assert.ok(yaw > 0 && yaw < 12, "the walker turns while all four feet bear it");
      assertNear(pivotOf(played.frame("walker", null, faced, side).rotation), 12, "pivot arrival", 0.5);
      for (const second of [start, middle, faced]) {
        for (const [i, { x, z }] of walkerHips(4).entries()) {
          const foot = feet[i]!;
          const where = `${foot} at ${second} from the ${side}`;
          assertNear(distanceOf(played.frame("walker", foot, second, side).position, { x, y: 0, z }), 0, where);
          assertNear(distanceOf(velocityAt(played, "walker", foot, second, side), ORIGIN), 0, where + " speed", 0.001);
        }
      }
    }
    const { rotation } = played.frame("walker", null, 1.0, "left");
    assertNear(pivotOf(rotation), 12, "trunk pivoted to speaker", 0.6);
  });

  test.each([-1, 1])("a delayed look turns only the hub toward speaker side %i", (side) => {
    const turn = (offset: number) => playActs({
      seconds: 1.8,
      bodies: [placeReacher({ id: "eyes", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionSocial.turnToSpeaker({
        id: "listen", from: STAGE_START, pivot: null, lasts: 0.4,
        looks: [{
          frame: onPart("eyes", "hub"), axis: { x: 0, y: 0, z: 1 },
          toward: worldAt({ x: side, y: REACHER_HEIGHT, z: 1 }), within: 1,
          by: [{ body: "eyes", of: "turn", axis: "about" }], rank: 425,
          begins: 0, arrives: 1, approach: { from: { ...STAGE_START, offset } },
        }],
      })],
    });
    const early = turn(0), late = turn(0.4);
    assert.ok(side * early.value("eyes", "turn", 0.4) > 1);
    assertNear(late.value("eyes", "turn", 0.4), 0, "before the stated approach", 0.5);
    for (const played of [early, late]) {
      assertSeconds(played, "listen", { faced: 1, end: 1.4 });
      assertActJoins(played, "eyes", ["hub", "tip"], ["listen/faced", "listen/end"]);
      const answers = played.report.statements.find(({ statement }) => statement.path.join("/") === "listen/way/looks0/way/points")?.answers;
      assert.ok(answers?.length && answers.every(({ outcome }) => outcome.type === "met"));
      for (const second of [0.4, 0.7, 1, 1.2, 1.4]) {
        assertNear(played.value("eyes", "lift", second), 40, "unselected lift", 0.5);
        assertNear(played.value("eyes", "bend", second), -80, "unselected bend", 0.5);
        if (second < 1) continue;
        assertNear(played.value("eyes", "turn", second), side * 45, "hub heading", 1.5);
        const direction = AutoMovieGeometryQuaternion.rotateVector(played.frame("eyes", "hub", second).rotation, { x: 0, y: 0, z: 1 });
        assert.ok(AutoMovieGeometryVector3.angleBetween(direction, { x: side, y: 0, z: 1 }) <= 1.5 * Math.PI / 180);
      }
    }
  });

  test("doubleTake covers several looks per take", (): void => {
    const played = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "eyes", length: 0.4, at: { x: 0, y: 0, z: 0 } }),
        placeReacher({ id: "head", length: 0.4, at: { x: 1, y: 0, z: 0 } }),
        box("sight", { x: 0.5, y: 1, z: 2 }),
      ],
      statements: [AutoMovieMotionSocial.doubleTake({
        id: "duo", from: STAGE_START,
        takes: [{ looks: [attends("eyes", "sight"), attends("head", "sight")], arrives: 0.5, stays: 0.4, shows: null }],
      })],
    });
    assert.ok(missOf(played, "eyes", "sight", 0.7) <= 2.5, "first look met");
    assert.ok(missOf(played, "head", "sight", 0.7) <= 2.5, "second look met");
  });

  test("doubleTake reports the fixed eye facing away from the target", (): void => {
    const missed = drawActs({
      seconds: 1, bodies: [box("fixedEye", { x: 0, y: 1, z: 0 }), box("behind", { x: 0, y: 1, z: -2 })],
      statements: [AutoMovieMotionSocial.doubleTake({
        id: "stuck", from: STAGE_START,
        takes: [{ looks: [{ frame: onPart("fixedEye", "middle"), axis: { x: 0, y: 0, z: 1 }, toward: onPart("behind", "middle"), within: 2 }], arrives: 0.4, stays: 0.2, shows: null }],
      })],
    });
    assertMissed(missed, "deg", "stuck/way/looks0Part0/way/points");
  });

  test("peek covers stated stance and empty returns and rests", (): void => {
    const played = playActs({
      seconds: 2,
      bodies: [placeReacher({ id: "face", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "eyes", length: 0.4, at: { x: 1, y: 0, z: 0 } }), box("sight", { x: 1.3, y: 1, z: 2 })],
      statements: [AutoMovieMotionSocial.peek({
        id: "peeks", from: STAGE_START, leans: place("face", MEETS, 0.7), looks: [attends("eyes", "sight")],
        rests: [], stays: 0.5, returns: [],
        stance: { bearings: [{ type: "stays", end: onPart("face"), on: worldAt({ x: 0, y: 0, z: 0 }) }], balanced: [] },
      })],
    });
    assertRootBearing(played, "peeks", "face", 0);
    assertSeconds(played, "peeks", { out: 0.7, end: 1.2, leaves: 1.2 });
    assertAt(played, "face", MEETS, [0.7, 1.2]);
  });
  test("two bodies jumping from the closer marks by relative durations still meet in flight", () => {
    meetInFlight(0.25, false);
  });
});
