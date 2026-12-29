import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { assertMissed } from "../../../internal/test/staging/assertMissed";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { armBase } from "../../../internal/test/staging/armBase";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeJawedReacher } from "../../../internal/test/staging/placeJawedReacher";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { readClosingGap } from "../../../internal/test/staging/readClosingGap";
import { jumpMargins, readJumpSupport } from "../../../internal/test/staging/readJumpSupport";
import { stageWork } from "../../../internal/test/staging/stageWork";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { traceActFailure } from "../../../internal/test/staging/traceActFailure";
import { traceContact } from "../../../internal/test/staging/traceContact";
import { walkerHips } from "../../../internal/test/staging/walkerHips";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionSocial } from "./AutoMovieMotionSocial";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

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

interface IExcess {
  leg: number;
  start: number;
  end: number;
  left: number;
  right: number;
}

// Stretching a whole walk by one staging time tolerance divides every
// acceleration by the same squared ratio. This is stricter than allowing
// the same delay on any shorter phase, and never accumulates per piece.
function kneeLimit(seconds: number, time: number): number {
  if (seconds === 0 || time === 0) return 10800;
  const stretch = 1 + time / seconds;
  return 10800 * (stretch * stretch);
}

/** A scalar cubic's acceleration is affine, so both ends cover even sub-frame peaks. */
function checkKnee({ times, coefficients }: IAutoMovieStagedCurve, leg: number, limit: number, excessive: IExcess[]): void {
  let start = times[0]!;
  for (let i = 0; i + 1 < times.length; ++i) {
    const end = times[i + 1]!;
    const left = 2 * coefficients[4 * i + 2]!;
    const right = left + 6 * coefficients[4 * i + 3]! * (end - start);
    if (!(Math.max(Math.abs(left), Math.abs(right)) <= limit)) excessive.push({ leg, start, end, left, right });
    start = end;
  }
}

test.each([8, 16])("landing acceleration reads each of %i spans once and respects the whole walk's time budget", (count) => {
  const seconds = count === 8 ? 3.5 : 5.5;
  const knots = Float64Array.from({ length: count + 1 }, (_, i) => i / 16);
  const coefficients = new Float64Array(count * 4);
  // The two reported landing peaks, a 2 deg/s² excess within 1 ms even
  // over 5.5 s, and a genuine 8 deg/s² excess at the last right endpoint.
  coefficients[2] = 10800.000000000002 / 2;
  coefficients[6] = -10800.000000000004 / 2;
  coefficients[10] = 5401;
  // A 5 deg/s² excess needs 0.81 ms over 3.5 s but 1.27 ms over 5.5 s.
  coefficients[14] = -5402.5;
  coefficients[15] = 16;
  coefficients[4 * count - 2] = 5401;
  coefficients[4 * count - 1] = 16;
  const inspect = (time: number) => {
    let reads = 0;
    const times = new Proxy(knots, {
      get(target, key) {
        if (key !== "length") ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const excess: IExcess[] = [];
    checkKnee({ kind: "scalar", width: 1, times, coefficients }, 1, kneeLimit(seconds, time), excess);
    return { reads, failures: excess.map(({ start }) => start * 16) };
  };
  const strict = inspect(0);
  const timed = inspect(0.001);
  assert.deepEqual(strict.failures, [0, 1, 2, 3, count - 1]);
  assert.deepEqual(timed.failures, seconds === 3.5 ? [count - 1] : [3, count - 1], JSON.stringify({ strict, timed }));
  assert.ok(strict.reads <= count + 1 && timed.reads <= count + 1);
  assert.equal(kneeLimit(0, 0.001), 10800);
});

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
  const strict: IExcess[] = [];
  const limit = kneeLimit(played.motion.interval.end - played.motion.interval.start, 0.001);
  for (const leg of order) {
    const knee = knees[leg]!;
    const curve = played.motion.curves[walker.coordinates[knee]!]!;
    checkKnee(curve, leg, kneeLimit(0, 0), strict);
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
      const a = coefficients[4 * i]!;
      const b = coefficients[4 * i + 1]!;
      const c = coefficients[4 * i + 2]!;
      const d = coefficients[4 * i + 3]!;
      return [{ start, end, from: a, to: a + h * (b + h * (c + h * d)),
        incoming: b, outgoing: b + h * (2 * c + h * 3 * d) }];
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

/** Degrees by which the axis of a tip misses the middle of a box. */
function missOf(played: IPlayedActs, id: string, target: string, second: number): number {
  const { position, rotation: { x, y, z, w } } = played.frame(id, "tip", second);
  const { position: aim } = played.frame(target, "middle", second);
  const way = [aim.x - position.x, aim.y - position.y, aim.z - position.z] as const;
  return (AutoMovieGeometryMath.acos((2 * (x * y - z * w) * way[0] + (1 - 2 * (x * x + z * z)) * way[1] + 2 * (y * z + x * w) * way[2]) / AutoMovieGeometryMath.hypot(...way)) * 180) / Math.PI;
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

describe("What bodies do with each other in company", (): void => {
  test("two ends stay hooked until the stamp upon them is over", (): void => {
    const played = playActs({
      seconds: 2.6, bodies: [...pair("one", "two"), ...pair("thumb", "other", 1)],
      statements: [AutoMovieMotionSocial.pinkyPromise({
        id: "promises", from: STAGE_START, arrives: 1, receives: UNSTATED, bearings: [], balanced: [], offers: place("one", MEETS, 1),
        hook: { clasp: clasp("one", "two"), closes: [], loads: 0.1, shake: null }, stamp: { a: tip("thumb"), b: tip("other"), hold: OPEN }, stamps: 0.4, presses: 0.3, returns: [place("one", BACK, 0.5)],
      })],
    });
    assertSeconds(played, "promises", { contact: 1, stamped: 1.5, leaves: 1.8, end: 2.3 });
    assertTogether(played, "one", "two", [1, 1.4, 1.8]);
    assertTogether(played, "thumb", "other", [1.5, 1.6, 1.8]);
    assertAt(played, "one", BACK, [2.3]);
  });

  test.each([2, 3])("after %d beats all signs open at one moment", (count): void => {
    const low: IAutoMovieVector3 = { x: 0.4, y: 0.7, z: 0.6 };
    const high: IAutoMovieVector3 = { ...low, y: 0.9 };
    const at = (id: string, target: IAutoMovieVector3, share: number) => ({ end: tip(id), target: worldAt(target), share, sets: null });
    const left = (target: IAutoMovieVector3): IAutoMovieVector3 => ({ ...target, x: -target.x });
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "one", length: 0.5, at: { x: 0.4, y: 0, z: 0 } }), placeReacher({ id: "two", length: 0.5, at: { x: -0.4, y: 0, z: 0 } }), member],
      statements: [AutoMovieMotionSocial.rockPaperScissors({
        id: "plays", from: STAGE_START, stance: { bearings: [], balanced: [] }, signs: bend(-30), opens: 0.3, stays: 0.5, returns: [],
        pumps: { period: { least: 0.5, most: 0.5 }, count, touches: [], places: [at("one", high, 0.5), at("two", left(high), 0.5), at("one", low, 1), at("two", left(low), 1)] },
        places: [{ end: tip("one"), target: worldAt(low), stance: UNSTATED }, { end: tip("two"), target: worldAt(left(low)), stance: UNSTATED }],
      })],
    });
    const thrown: number = 0.5 * count;
    assertSeconds(played, "plays", { thrown, shown: thrown + 0.3, leaves: thrown + 0.8, end: thrown + 0.8 });
    for (let beat = 1; beat <= count; beat++) {
      assertAt(played, "one", low, [0.5 * beat]);
      assertAt(played, "two", left(low), [0.5 * beat]);
      assertAt(played, "two", left(high), [0.5 * beat - 0.25]);
    }
    assertNear(played.value("member", "bend", thrown), -80, "the sign is closed at the last beat", 0.51);
    for (const later of [0.3, 0.5, 0.8]) assertNear(played.value("member", "bend", thrown + later), -30, `the sign at ${later}`, 0.51);
  });

  test.each([false, true])("each beat has its own ends, and the next ones wait for it, bearing %s", (bearing): void => {
    const beat = (one: string, two: string, arrives: number, stays: number, draws: readonly ReturnType<typeof place>[]) =>
      ({ meets: [{ grip: clasp(one, two), closes: null }] as const, arrives, loads: 0.1, stays, draws, pose: UNSTATED });
    const played = playActs({
      seconds: 2.6, bodies: [...pair("palm", "palms"), ...pair("fist", "fists", 1)],
      statements: [AutoMovieMotionSocial.secretHandshake({
        id: "greets", from: STAGE_START, stance: { bearings: bearing ? [{ type: "stays", end: onPart("palm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] : [], balanced: [] },
        beats: [beat("palm", "palms", 0.8, 0.4, [place("palm", MEETS, 0.3)]), beat("fist", "fists", 0.5, 0.3, [])], returns: [place("fist", { ...BACK, x: 1 }, 0.4)],
      })],
    });
    if (bearing) assertRootBearing(played, "greets", "palm", 0);
    assertSeconds(played, "greets", { contact0: 0.8, leaves0: 1.2, contact1: 1.7, leaves1: 2, end: 2.4 });
    assertTogether(played, "palm", "palms", [0.8, 1, 1.2]);
    assertAt(played, "palm", MEETS, [1.1, 1.2]);
    assertAt(played, "fist", played.frame("fist", "tip", 0).position, [0.6, 1.2]);
    assertTogether(played, "fist", "fists", [1.7, 1.8, 2]);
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
    const jump = (id: string, x: number): AutoMovieMotionSocial.IChestBump.IJump => {
      const feet = walkerHips(4).map((hip, leg) => ({
        a: worldAt({ x: hip.x + x, y: 0, z: hip.z }), b: onPart(id, `foot${leg}`),
      }));
      return { leaves: feet, lands: feet, turns: null, air: UNSTATED, low: {
        ...UNSTATED, root: { frame: onPart(id), in: { type: "world" }, place: { x, y: 0.4, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } },
      } };
    };
    const clock = { id: "starts", from: STAGE_START, crouches: 0.4, pushes: 0.25, flies: 0.4, lasts: 0.5 };
    const { played, errors } = drawActs({
      seconds: 1.8,
      bodies: kind === "single" ? [one] : [one, two],
      statements: [kind === "single"
        ? AutoMovieMotionPassage.jump({ ...clock, ...jump("one", 0), air: { ...UNSTATED, share: 0.5 } })
        : AutoMovieMotionSocial.chestBump({
            ...clock, jumps: [jump("one", 0), jump("two", apart)], share: 0.5, dwell: 0.05,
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
  });

  test("a look goes away and comes back, and something shows with it", (): void => {
    const take = (target: string, arrives: number, stays: number, shows: AutoMovieMotionSocial.IDoubleTake.ITake["shows"]) => ({ looks: [attends("eyes", target)] as const, arrives, stays, shows });
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "eyes", length: 0.4, at: { x: 0, y: 0, z: 0 } }), member, box("sight", { x: 0.6, y: 1, z: 2 }), box("away", { x: -0.6, y: 1, z: 2 })],
      statements: [AutoMovieMotionSocial.doubleTake({ id: "looks", from: STAGE_START, takes: [take("sight", 0.5, 0.3, null), take("away", 0.5, 0.4, null), take("sight", 0.3, 0.6, { bends: bend(-30), arrives: 0.2 })] })],
    });
    assertSeconds(played, "looks", { arrival0: 0.5, leaves0: 0.8, arrival1: 1.3, leaves1: 1.7, arrival2: 2, leaves2: 2.6, end: 2.6 });
    for (const [target, seconds] of [["sight", [0.5, 0.7]], ["away", [1.3, 1.6]], ["sight", [2, 2.5]]] as const)
      for (const second of seconds) assert.ok(missOf(played, "eyes", target, second) <= 2.5, `${target} at ${second}`);
    assertNear(played.value("member", "bend", 1.7), -80, "nothing shows before", 0.01);
    for (const second of [1.9, 2.5]) assertNear(played.value("member", "bend", second), -30, `it shows at ${second}`, 0.51);
  });

  test("a frame comes out, stays while something looks and rests, and goes back", (): void => {
    const played = playActs({
      seconds: 2.5,
      bodies: [
        placeReacher({ id: "face", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "eyes", length: 0.4, at: { x: 1, y: 0, z: 0 } }), placeReacher({ id: "hand", length: 0.5, at: { x: -1, y: 0, z: 0 } }),
        box("sight", { x: 1.3, y: 1, z: 2 }), box("edge", { x: -1, y: 0.7, z: 0.6 }),
      ],
      statements: [AutoMovieMotionSocial.peek({
        id: "peeks", from: STAGE_START, leans: place("face", MEETS, 0.8), looks: [attends("eyes", "sight")], rests: [{ a: onPart("edge", "top"), b: tip("hand"), hold: OPEN }],
        stays: 0.7, returns: [place("face", BACK, 0.4)], stance: { bearings: [], balanced: [] },
      })],
    });
    assertSeconds(played, "peeks", { out: 0.8, leaves: 1.5, end: 1.9 });
    assertAt(played, "face", MEETS, [0.8, 1.2, 1.5]);
    assertAt(played, "hand", { x: -1, y: 0.75, z: 0.6 }, [0.8, 1.5]);
    for (const second of [0.8, 1.5]) assert.ok(missOf(played, "eyes", "sight", second) <= 2.5, `eyes at ${second}`);
    assertAt(played, "face", BACK, [1.9]);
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
    assertSeconds(played, "greets", { contact0: 0.8, leaves0: 1.2, contact1: 1.7, leaves1: 2, end: 2 });
    assertNear(played.value("fist", "turn", 0.8), 15, "beat 0 pose applied", 1);
    assertTogether(played, "palm", "palms", [0.8, 1, 1.2]);
    const closed = readClosingGap(played, "palm", ["jaw"], "palms")(1, 1.2, 12);
    for (const { least } of [closed.first, closed.last]) assertNear(least, 0, () => `the jaw touches the partner ${JSON.stringify(closed)}`, 0.002);
    assertNear(distanceOf(played.frame("palm", "tip", 1.2, "left").position, played.frame("palm", "tip", 1.2).position), 0, "continuity between contacts", 0.005);
  });

  test("chestBump covers alternate share, turns, lasts: null, and multiple meetings", (): void => {
    const [height, apart] = [0.52, 0.3];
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
          { a: onPart("one", "flank0"), b: onPart("two", "flank1"), hold: OPEN },
        ],
      })],
    }, (read) => JSON.stringify(flightSides(read, "bumps")));
    assertNear(played.second("bumps/contact"), 0.5 + 0.4 * 0.4, `share 0.4 shifts contact moment ${assertFlight(played, 0.4)}`);
    assertNear(distanceOf(played.frame("one", "flank0", 0.66, "left").position, played.frame("two", "flank1", 0.66, "left").position), 0, "multi-meet contact");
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
    const { y, w } = played.frame("walker", null, 1.0, "left").rotation;
    assertNear((2 * AutoMovieGeometryMath.atan2(y, w) * 180) / Math.PI, 12, "trunk pivoted to speaker", 0.6);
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
    assertSeconds(played, "peeks", { out: 0.7, leaves: 1.2, end: 1.2 });
    assertAt(played, "face", MEETS, [0.7, 1.2]);
  });
  test("two bodies jumping from the closer marks by relative durations still meet in flight", () => {
    meetInFlight(0.25, false);
  });
});

test("four point support distinguishes unloaded feet, tipping and slip", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const centre = { ...zero, y: 0.5 };
  const load = { ...zero, y: 200 };
  assert.deepEqual(jumpMargins(centre, zero, zero, 0.8), { lift: 0, shear: 0, across: 0, along: 0, yaw: 0 });
  assert.equal(jumpMargins(centre, load, { ...zero, z: 20 }, 0.8).across, 0);
  assert.equal(jumpMargins(centre, load, { ...zero, x: 51 }, 0.8).along, -1);
  assert.equal(jumpMargins(centre, { ...load, x: 161 }, zero, 0.8).shear, -1);
  assert.equal(jumpMargins(centre, { ...load, x: 40 }, zero, 0.8).across, 0);
  assert.equal(jumpMargins({ ...centre, x: 0.1 }, { ...load, x: 40 }, zero, 0.8).across, 20);
  assert.ok(jumpMargins(centre, load, { ...zero, y: 50 }, 0.8).yaw < 0);
});
