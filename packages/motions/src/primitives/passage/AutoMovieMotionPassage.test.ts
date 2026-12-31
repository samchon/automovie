import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath, AutoMovieGeometryTolerance } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { inspect } from "node:util";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { at } from "../../internal/statement/at";
import { facing } from "../../internal/statement/facing";
import { leaning } from "../../internal/statement/leaning";
import { sharedNumber } from "../../internal/statement/sharedNumber";
import { sum } from "../../internal/statement/sum";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertEventOrder } from "../../internal/test/staging/assertEventOrder";
import { assertMissed } from "../../internal/test/staging/assertMissed";
import { assertNear } from "../../internal/test/staging/assertNear";
import { assertRelationChange } from "../../internal/test/staging/assertRelationChange";
import { assertRelationGap } from "../../internal/test/staging/assertRelationGap";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { drawnAbout } from "../../internal/test/staging/drawnAbout";
import { findStatement } from "../../internal/test/staging/findStatement";
import { measured } from "../../internal/statement/measured";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { placeWalker } from "../../internal/test/staging/placeWalker";
import { playActs } from "../../internal/test/staging/playActs";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { sharedDraws } from "../../internal/test/staging/sharedDraws";
import { traceLegLimit } from "../../internal/test/staging/traceLegLimit";
import { traceActFailure } from "../../internal/test/staging/traceActFailure";
import { velocityAt } from "../../internal/test/staging/velocityAt";
import { walkerGait } from "../../internal/test/staging/walkerGait";
import { walkerHips } from "../../internal/test/staging/walkerHips";
import { walkerSteps } from "../../internal/test/staging/walkerSteps";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "./AutoMovieMotionPassage";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const HEIGHT: number = 0.52;
const SPEED: number = 0.24;
const ground: IAutoMovieStagingBody = placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const spot = (x: number, z: number): IAutoMovieFrameOffset => ({ type: "offset", from: onPart("ground", "top"), by: { position: { x, y: 0, z }, rotation: STILL } });
const PASSES: number = 3;

/**
 * A walker that can make a whole turn in 0.4 s. It leaves at 15.7 rad/s while its feet still stand. Four hips 0.3 m from
 * the axis would pass over their feet at 4.7 m/s, which bends a knee by twice what it can, and two at 0.1 m do so at 1.6 m/s.
 *
 * Its soles give a turn of at most 0.8 * 0.22 m for each newton that they bear. Its weight then turns a trunk of 0.8 kg m^2 by
 * 43 rad/s^2, and gaining that speed needs 153 rad/s^2 against the turn and 309 rad/s^2 along it, so its mass has to be near the axis.
 */
const TURNER = { legs: 2, sole: { x: 0.11, z: 0.06 }, isSlender: true } as const;

/** Show open bounds and every sample, including the support trace nested in a landing failure. */
const TRACE_OPTIONS = {
  depth: null, maxArrayLength: null, maxStringLength: null, compact: true, breakLength: Infinity, colors: false,
} as const;

/** Distinguish an accelerating holder from motion relative to it at the first support miss. */
function supportTrace(played: ReturnType<typeof playActs>): string {
  const { motion, report } = played;
  const first = report.limits.filter(({ limit, answer }) =>
    limit.field === "support" && answer.outcome.type !== "met")
    .sort((a, b) => a.answer.interval.start - b.answer.interval.start)[0];
  if (!first) return "No support miss";
  const { interval, worst } = first.answer;
  const times = new Set([interval.start, worst ?? interval.start, interval.end]);
  const samples = Array.from(times).flatMap((second) => (["left", "right"] as const).map((side) => {
    const sample = played.reader.read({ second, side, rates: true });
    const bodies = motion.bodies.flatMap(({ id, placements }, index) => {
      const state = sample.bodies[index];
      if (state?.type !== "present" || id === "ground") return [];
      const placement = placements.find(({ interval: { start, end } }) =>
        side === "left" ? start < second && second <= end : start <= second && second < end);
      const curve = placement && motion.curves[placement.place];
      const spot = curve && AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, second, side, curve.repeats?.count);
      const acceleration = curve && spot && !spot.outside ? [0, 1, 2].map((axis) =>
        AutoMovieGeometryCubicPieceOperations.cubicAcceleration(curve.coefficients, 4 * (spot.piece * curve.width + axis), spot.seconds)) : null;
      // Only the free walker has all its mass (20 kg) at this world origin.
      const reaction = id === "walker" && placement?.type === "free" && acceleration
        ? acceleration.map((a, axis) => 20 * (a + (axis === 1 ? 9.81 : 0))) : null;
      return [{ id, placement, acceleration, reaction, root: Array.from(state.frames.subarray(0, 7)),
        velocity: state.velocities && Array.from(state.velocities.subarray(0, 6)) }];
    });
    return { second, side, bodies, contacts: Array.from(sample.relations, (i) => motion.relations[i]!.statement) };
  }));
  return inspect({ first, samples }, TRACE_OPTIONS);
}

/** Compare the played root and the first missed foot at the boundaries and peak of its miss. */
function landingTrace(played: ReturnType<typeof playActs>): string {
  const { motion, report } = played;
  const index = motion.bodies.findIndex(({ id }) => id === "walker");
  const body = motion.bodies[index]!;
  const knee = body.rig.coordinates.findIndex(({ of }) => of === "knee0");
  const first = report.statements.find(({ statement }) => statement.path.at(-1) === "lands0")
    ?.answers.filter(({ part, worst, outcome }) => part === "y" && worst !== null && outcome.type !== "met")
    .sort((a, b) => a.interval.start - b.interval.start)[0];
  if (!first || first.worst === null) return "No vertical miss of lands0\n" + supportTrace(played);
  const { interval, worst } = first;
  const samples = [interval.start, worst, interval.end].flatMap((second) => (["left", "right"] as const).map((side) => {
    const sample = played.reader.read({ second, side, rates: true });
    const state = sample.bodies[index];
    if (state?.type !== "present") return { second, side };
    const pose = played.pose("walker", sample);
    const hip = pose("thigh0").position;
    const sole = pose("foot0").position;
    const reach = 0.6 * AutoMovieGeometryMath.cos(state.values[knee]! * Math.PI / 360);
    return {
      second, side, height: pose(null).position.y, vertical: state.velocities?.[1], foot: sole.y,
      hip, sole, reach, measured: distanceOf(hip, sole), rotation: pose(null).rotation,
      contacts: Array.from(sample.relations, (i) => motion.relations[i]!.statement),
      knee: state.values[knee], rate: state.rates?.[knee],
    };
  }));
  const knots = (curve: number) => motion.curves[curve]?.times.filter((at) => interval.start <= at && at <= interval.end);
  const root = body.placements.flatMap((one) => one.type === "free" ? Array.from(knots(one.place) ?? []) : []);
  const placements = body.placements.filter((one) => one.interval.start <= interval.end && interval.start <= one.interval.end);
  return inspect({
    samples, root, placements, support: supportTrace(played), bend: Array.from(knots(body.coordinates[knee]!) ?? []),
  }, TRACE_OPTIONS);
}

/** Give the complete flight clock and its limiting joints on an unexpected beat. */
function flightClock(
  played: ReturnType<typeof playActs>,
  requested?: { fixed: boolean; begin: number; low: number; leave: number; land: number },
): string {
  const index = played.motion.bodies.findIndex(({ id }) => id === "walker");
  const coordinates = played.motion.bodies[index]!.rig.coordinates;
  const knees = coordinates.filter(({ of }) => of === "knee0");
  assert.equal(knees.length, 1);
  const knee = coordinates.indexOf(knees[0]!);
  const beats = ["begin", "low", "leave", "air", "land"].map((name) => {
    const second = played.second(`jumps/${name}`);
    const edge = name === "leave" || name === "land";
    const sides: { root: number[]; rate: number }[] | undefined = edge ? [] : undefined;
    const read = (side: "left" | "right") => {
      const sample = played.reader.read({ second, side, rates: edge });
      const state = sample.bodies[index];
      assert.ok(state?.type === "present");
      if (sides) {
        assert.ok(state.velocities && state.rates);
        sides.push({ root: [...state.velocities.subarray(0, 6)], rate: state.rates[knee]! });
      }
      return { sample, values: state.values };
    };
    if (edge) read("left");
    const { sample, values } = read("right");
    const { position, rotation } = played.pose("walker", sample)(null);
    const pitch = 2 * AutoMovieGeometryMath.atan2(rotation.x, rotation.w) * 180 / Math.PI;
    return { name, second, position, rotation, pitch, knee: values[knee] ?? assert.fail("knee0"), sides };
  });
  const limits = played.report.limits.filter(({ limit }) => limit.part === "knee0");
  const goals = played.report.statements.flatMap(({ statement, answers }) => {
    const name = statement.path.at(-1);
    if (name !== "upright" && name !== "rootLow" && name !== "leaves0" && name !== "lands0") return [];
    return [{ name, answers: answers.filter(({ part, outcome }) => part === "turnX" || outcome.type !== "met") }];
  });
  const rounds = played.report.rounds.filter(({ work }) => work === "duration" || work === "seconds" || work === "refinement");
  const end = played.motion.instants.find(({ statement }) => statement.path.join("/") === "jumps/end")?.second;
  return JSON.stringify({ requested, beats, end, goals, limits, rounds });
}

describe("A body that goes from place to place", (): void => {
  test.each([
    // One of two feet stands alone, so its sole has to reach below the trunk.
    { legs: 2, sole: { x: 0.11, z: 0.06 }, end: 3.5 },
    { legs: 4, sole: undefined, end: 7.5 },
    { legs: 6, sole: undefined, end: 3.5 },
  ])("$legs ends take turns at their places while the body goes evenly", ({ legs, sole, end }): void => {
    const hips: readonly IAutoMovieVector3[] = walkerHips(legs);
    const { phases, stance, period } = walkerGait(legs);
    const { steps, seconds } = walkerSteps({ legs, height: HEIGHT, speed: SPEED, passes: PASSES });
    const played = playActs({
      seconds, bodies: [ground, placeWalker({ id: "walker", legs, height: HEIGHT, speed: SPEED, ...(sole ? { sole } : {}) })],
      statements: [AutoMovieMotionPassage.steps({ ...steps, id: "goes", from: STAGE_START })],
    });
    // Three passes, and the last end runs later than they do by its phase, half a pass or three quarters.
    assertNear(played.second("goes/end"), end, "end");
    for (const second of [0, 0.7, 1.4, 2.3]) assertNear(played.frame("walker", null, second).position.z, SPEED * second, `trunk at ${second}`, 0.003);
    hips.forEach((hip, leg): void => {
      const phase: number = phases[leg] ?? assert.fail(`phase of leg ${leg}`);
      for (let pass = 0; pass < PASSES; pass++) {
        // The hip passes over the foot in the middle of its stance.
        const place: IAutoMovieVector3 = { x: hip.x, y: 0, z: hip.z + SPEED * period * (pass + phase + stance / 2) };
        for (const share of [0.02, 0.3, 0.58]) {
          const second: number = period * (pass + phase + share);
          assertNear(distanceOf(played.frame("walker", `foot${leg}`, second).position, place), 0, `foot ${leg} at ${second}`);
        }
        const swing: number = period * (pass + phase + (1 + stance) / 2);
        const height: number = played.frame("walker", `foot${leg}`, swing).position.y;
        // The knee and the hip through the swing tell whether one of its lifts is missing.
        const joints = () => [-0.2, -0.1, 0, 0.1, 0.2].map((later) => swing + later).filter((second) => second <= seconds)
          .map((second) => [second, played.value("walker", `knee${leg}`, second), played.value("walker", `hip${leg}`, second, "swing")]);
        if (swing < 2.4 * period) assert.ok(height > 0.005, `foot ${leg} drags at ${swing}: ${height}, with its knee and hip at ${JSON.stringify(joints())}`);
      }
    });
  });

  // Three of six feet reach far enough ahead of the trunk to bear it while it brakes.
  test("the trunk of a machine on six legs comes to rest at its stated moment, before the last legs have done their pass", (): void => {
    const { steps: { carrier, ...steps }, seconds } = walkerSteps({ legs: 6, height: HEIGHT, speed: 0.08, passes: 2 });
    const played = playActs({
      bodies: [ground, placeWalker({ id: "walker", legs: 6, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionPassage.steps({
        ...steps, id: "goes", from: STAGE_START, carrier: { ...carrier!, pace: { type: "even", ramp: 0.5 } }, arrives: { type: "instant", id: "goes/end", offset: -0.25 },
        rests: { frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: HEIGHT, z: 0.08 * seconds }, facing: 0, spread: { distance: 0.003, angle: 0.5 } },
      })],
    });
    const trunk = (second: number): number => played.frame("walker", null, second).position.z;
    assertNear(played.second("goes/end"), seconds, "end");
    // Equal ramps at both ends have it half way at half its time.
    assertNear(trunk((seconds - 0.25) / 2), 0.04 * seconds, "half way", 0.003);
    for (const second of [seconds - 0.25, seconds - 0.1, seconds]) assertNear(trunk(second), 0.08 * seconds, `at rest at ${second}`, 0.003);
    for (const side of ["left", "right"] as const) {
      const walker = played.reader.read({ second: seconds - 0.25, side, rates: true }).bodies[1];
      assert.ok(walker?.type === "present" && walker.velocities);
      assertNear(walker.velocities[2]!, 0, "stops at arrival", 0.001);
    }
  });

  test("a stand that begins late in a pass lasts into the next one", (): void => {
    const place: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0.65 };
    const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { ...place, y: 0.3 } });
    const played = playActs({
      seconds: 3.5, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionPassage.steps({
        id: "taps", from: STAGE_START, period: { least: 1, most: 1 }, count: 3, balanced: [], shift: null, beside: [], carrier: null,
        ends: [{
          id: "tip", phase: 0, limb: null, hangs: true,
          contacts: [{
            a: onPart("table", "top"), b: onPart("arm", "tip"), from: 0.8, to: 1.2, begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 },
            hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          }],
        }],
      })],
    });
    assertNear(played.second("taps/end"), 3, "end");
    for (const second of [0.8, 1, 1.19, 1.8, 2, 2.19, 2.8, 2.99]) assertNear(distanceOf(played.frame("arm", "tip", second).position, place), 0, `tip at ${second}`);
    for (const second of [1.5, 2.5]) assert.ok(played.frame("arm", "tip", second).position.y > place.y + 0.005, `the tip is lifted at ${second}`);
  });

  test("a joint that two positions of a pass lead goes through the first one without a stop", (): void => {
    const to = (name: string, share: number, value: number) => ({
      name, share, root: null, named: [],
      bends: [{ coordinate: share === 1 ? { of: "bend", body: "arm" } : { body: "arm", of: "bend" }, value }],
    });
    const played = playActs({
      seconds: 1, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionPassage.repeat({
        id: "unfolds", from: STAGE_START, period: { least: 1, most: 1 }, count: 1,
        parts: [{ id: "arm", phase: 0, overlap: 0.2, contacts: [], joints: [], positions: [to("half", 0.5, -50), to("open", 1, -20)] }],
      })],
    });
    assertNear(played.value("arm", "bend", 0.5), -50, "the position on the way", 0.51);
    // Distance alone cannot rule out two eased steps with a stop at their meeting.
    const bend = played.motion.bodies[0]!.rig.coordinates.findIndex(({ of }) => of === "bend");
    const speeds = (["left", "right"] as const).map((side) => {
      const sample = played.reader.read({ second: 0.5, side, rates: true }).bodies[0]!;
      assert.ok(sample.type === "present" && sample.rates);
      return sample.rates[bend]!;
    });
    assert.ok(speeds.every((rate) => rate > 1e-8));
    assertNear(speeds[0]!, speeds[1]!, "continuous speed", 1e-8);
    const covered = played.value("arm", "bend", 0.55) - played.value("arm", "bend", 0.45);
    assert.ok(covered > 60 * 0.1 / 4, `${covered} degrees between 0.45 and 0.55 s`);
  });

  test("a part can stop at its middle position or carry speed through it by an authored share", (): void => {
    const position = (name: string, share: number, value: number) => ({
      name, share, root: null, named: [], bends: [{ coordinate: { body: "arm", of: "bend" }, value }],
    });
    for (const overlap of [0, sum(0.05, 0.1)]) {
      const played = playActs({
        seconds: 1, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
        statements: [AutoMovieMotionPassage.repeat({
          id: "unfolds", from: STAGE_START, period: { least: 1, most: 1 }, count: 1,
          parts: [{
            id: "arm", phase: 0, overlap, contacts: [], joints: [],
            positions: [position("half", 0.5, -50), position("open", 1, -20)],
          }],
        })],
      });
      const second = played.second("unfolds/way/half0");
      assertNear(second, 0.5, "authored arrival", 1e-6);
      assertNear(played.value("arm", "bend", second), -50, "middle position", 0.5);
      const bend = played.motion.bodies[0]!.rig.coordinates.findIndex(({ of }) => of === "bend");
      const rates = (["left", "right"] as const).map((side) => {
        const sample = played.reader.read({ second, side, rates: true }).bodies[0]!;
        assert.ok(sample.type === "present" && sample.rates);
        return sample.rates[bend]!;
      });
      assertNear(rates[0]!, rates[1]!, "joined rate", 1e-8);
      if (overlap === 0) assertNear(rates[0]!, 0, "authored stop", 1e-8);
      else assert.ok(rates[0]! > 1e-8, "authored overlap");
    }
  });

  test("parts go through their positions and touches in every pass, each from its own phase", (): void => {
    const place: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0.65 };
    const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { ...place, y: 0.3 } });
    const bend = (value: number) => [{ coordinate: { body: "other", of: "bend" }, value }];
    const turn = (share: number, value: number) => ({ share, values: [{ of: "turn", value }] as const });
    const played = playActs({
      seconds: 2.6, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "other", length: 0.3, at: { x: 3, y: 0, z: 0 } })],
      statements: [AutoMovieMotionPassage.repeat({
        id: "works", from: STAGE_START, period: { least: 1, most: 1 }, count: 2,
        parts: [
          {
            id: "taps", phase: 0, overlap: 0, positions: [], joints: [],
            contacts: [{
              a: onPart("table", "top"), b: onPart("arm", "tip"), from: 0.4, to: 0.6, sets: 1, begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 },
              hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
            }],
          },
          {
            id: "nods", phase: 0.25, overlap: 0.2, contacts: [],
            positions: [{ name: "low", share: 0.3, until: 0.5, root: null, named: [], bends: bend(-30) }, { name: "high", share: 1, root: null, named: [], bends: bend(-80) }],
            joints: [{ body: "other", pace: { type: "keyed" }, keys: [turn(0, 0), turn(0.5, 20), turn(1, 0)] }],
          },
        ],
      })],
    });
    assertNear(played.second("works/end"), 2.25, "end");
    for (const pass of [0, 1]) {
      assertNear(played.second(`works/way/low${pass}`), pass + 0.55, `low of pass ${pass}`);
      assertNear(played.second(`works/way/high${pass}`), pass + 1.25, `high of pass ${pass}`);
      for (const share of [0.4, 0.5, 0.59]) assertNear(distanceOf(played.frame("arm", "tip", pass + share).position, place), 0, `touch at ${pass + share}`);
      for (const share of [0.55, 0.65, 0.75]) assertNear(played.value("other", "bend", pass + share), -30, `low at ${pass + share}`, 0.51);
      assertNear(played.value("other", "bend", pass + 1.25), -80, `high after pass ${pass}`, 0.51);
      assertNear(played.value("other", "turn", pass + 0.75), 20, `joint in pass ${pass}`, 0.1);
    }
    assert.ok(played.frame("arm", "tip", 1).position.y > place.y + 0.005, "it is lifted between the passes");
  });

  test("an end goes to its target and from there into a touch that lasts over the border of two passes, at seconds of the pass", (): void => {
    const place: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0.65 };
    const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { ...place, y: 0.3 } });
    const above: IAutoMovieFrameOffset = { type: "offset", from: onPart("table", "top"), by: { position: { x: 0, y: 0.1, z: 0 }, rotation: STILL } };
    const played = playActs({
      seconds: 4.2, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionPassage.repeat({
        id: "dips", from: STAGE_START, period: { least: 2, most: 2 }, count: 2,
        parts: [{
          id: "tip", phase: 0, overlap: 0, joints: [],
          positions: [{ name: "up", share: 1, of: 2, root: null, named: [], ends: [{ end: onPart("arm", "tip"), target: above }], bends: [] }],
          contacts: [{
            a: onPart("table", "top"), b: onPart("arm", "tip"), from: 1.5, to: 2.3, of: 2, comes: 1, sets: null, begin: { over: 0, clear: 0 }, end: { over: 0, clear: 0 },
            hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          }],
        }],
      })],
    });
    assertNear(played.second("dips/end"), 4, "end");
    const height = (second: number): number => played.frame("arm", "tip", second).position.y - place.y;
    for (const second of [1, 3]) assertNear(height(second), 0.1, `up at ${second}`, 0.002);
    for (const second of [1.5, 2, 2.29, 3.5, 3.99]) assertNear(distanceOf(played.frame("arm", "tip", second).position, place), 0, `down at ${second}`);
  });

  test.each([
    [0, 0.015, 0.49, true], [32, 0.015625, 0.5, true], [-32, 0.016, 0.51, false],
  ] as const)("the final frame and size use the panel's local extent at world x = %d", (x, miss, yaw, accepted) => {
    // A 3.125 m panel allows 15.625 mm even when its target offset is zero.
    const spread = { distance: 0.015625, angle: 0.5 };
    const origin = onPart("panel", "middle");
    const panel = placeBox({ id: "panel", half: { x: 0.1, y: (3.125 + miss) / 2, z: 0.1 }, mass: null, at: { ...ORIGIN, x } });
    assert.ok(panel.rig.type === "rig");
    // Both sites are on the same panel. Their separation and relative yaw survive any root motion.
    const when = { ...STAGE_START, offset: 0.5 };
    const site = onPart("panel", "mark");
    const ahead = { x: 0, y: 0, z: 1 };
    const zero = { least: 0, most: 0 };
    const mark = {
      id: "mark", material: "wood", surface: { type: "point" as const },
      on: { type: "link" as const, id: "box", frame: { position: { ...ORIGIN, x: miss }, rotation: rotatedBy("y", -yaw) } },
    };
    const result = drawActs({
      seconds: 1, bodies: [{ ...panel, rig: { ...panel.rig, sites: [...panel.rig.sites!, mark] } }],
      statements: [AutoMovieMotionPassage.course({
        id: "check", from: STAGE_START, balanced: [], contacts: [],
        beats: [{
          name: "arrives", arrives: 0.5, sets: null, turns: null, joints: [],
          root: null, named: [],
          free: [
            { ...measured("position", when, { type: "distance", from: origin, to: site }, zero, spread.distance), required: true },
            measured("yaw", when, { type: "angle", a: origin, b: site, axisA: ahead, axisB: ahead, about: { x: 0, y: 1, z: 0 } }, zero, spread.angle),
            { ...measured("height", when, { type: "distance", from: onPart("panel", "bottom"), to: onPart("panel", "top") },
              { least: 3.125, most: 3.125 }, spread.distance), required: true },
          ],
        }],
      })],
    });
    const { played } = result;
    const at = played.second("check/arrives");
    assert.equal(at, 0.5);
    const frame = (site: string) => played.frame("panel", site, at);
    const { position, rotation } = frame("mark");
    const height = distanceOf(frame("bottom").position, frame("top").position);
    const shift = distanceOf(position, frame("middle").position);
    const angle = 360 * AutoMovieGeometryMath.atan2(Math.abs(rotation.y), Math.abs(rotation.w)) / Math.PI;
    assert.ok(shift > 0 && angle > 0 && height > 3.125, JSON.stringify({ shift, angle, height, position }));
    assert.equal(shift <= spread.distance, accepted);
    assert.equal(height - 3.125 <= spread.distance, accepted);
    assert.equal(angle <= spread.angle, accepted, JSON.stringify({ angle, yaw, rotation }));
    // The local target is the origin, so the panel provides the scale.
    // Keep the measured displacement, height and angle above independent
    // of the shared policy used by consumers of the same pose.
    const middle = frame("middle");
    assert.equal(AutoMovieGeometryTolerance.withinPosition(position, middle.position, 0, 3.125), accepted);
    assert.equal(AutoMovieGeometryTolerance.withinSize(height, 3.125), accepted);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(rotation, middle.rotation), accepted, JSON.stringify({ angle, yaw, rotation }));
    assert.ok(AutoMovieGeometryTolerance.withinRotation(rotation, {
      x: -rotation.x, y: -rotation.y, z: -rotation.z, w: -rotation.w,
    }));
    for (const [name, unit] of [["position", "m"], ["yaw", "deg"], ["height", "m"]] as const) {
      const path = "check/way/" + name;
      if (!accepted) assertMissed(result, unit, path);
      else {
        const row = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
        assert.ok(row && row.answers.length > 0, path);
        for (const { outcome } of row.answers) assert.equal(outcome.type, "met", JSON.stringify({ path, outcome }));
      }
    }
    const source = ["statements", 2, "statements", 3, "statements"];
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), accepted ? [] : [
      ["missed", [...source, 0, "required"]], ["missed", [...source, 2, "required"]],
    ]);
    assert.deepEqual(result.warnings.map(({ kind, segments }) => [kind, segments]), accepted ? [] : [
      ["missed", [...source, 1]],
    ]);
    if (!accepted) {
      for (const [name, actual, finding] of [
        ["position", shift, result.errors[0]], ["height", height - 3.125, result.errors[1]], ["yaw", angle, result.warnings[0]],
      ] as const) {
        const path = "check/way/" + name;
        const answer = played.report.statements.find(({ statement }) => statement.path.join("/") === path)?.answers[0];
        assert.ok(answer && answer.outcome.type === "nearest" && finding, JSON.stringify({ path, answer, finding }));
        assert.ok(finding.reason.includes(path));
        assert.equal(finding.value, answer.outcome.remains.value);
        assertNear(answer.outcome.remains.value, actual, path, name === "yaw" ? 0.005 : 0.0001);
      }
    }
  });

  test("contacts before, after and beside the passes cover different intervals while a hanging tip waits for its pass", () => {
    const place = { x: 0, y: 0.6, z: 0.65 };
    const feet = ["early", "late", "still"].map((id, i) => placeBox({
      id, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, at: { x: i + 2, y: 0.05, z: 0 },
    }));
    const sole = (id: string, x: number) => ({ a: worldAt({ x, y: 0, z: 0 }), b: onPart(id, "bottom") });
    const early = sole("early", 2);
    const late = sole("late", 3);
    const played = playActs({
      seconds: 1.5, bodies: [
        ...feet, placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { ...place, y: 0.3 } }),
      ],
      statements: [AutoMovieMotionPassage.steps({
        id: "march", from: STAGE_START, period: { least: 1, most: 1 }, count: 1, balanced: [], shift: null, carrier: null,
        beside: [{ ...sole("still", 4), from: STAGE_START, to: null }],
        ends: [
          { id: "early", phase: 0, limb: null, hangs: false, contacts: [{ ...early, from: 0, to: 1 }], after: [early] },
          { id: "late", phase: 0.5, limb: null, hangs: false, contacts: [{ ...late, from: 0, to: 1 }], before: [late] },
          { id: "tip", phase: 0.5, limb: null, hangs: "pass", contacts: [{
            a: onPart("table", "top"), b: onPart("arm", "tip"), from: 0.5, to: 0.7,
            begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 },
            hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          }] },
        ],
      })],
    });
    for (const [name, start, end] of [["earlyAfter0", 1, 1.5], ["lateBefore0", 0, 0.5], ["beside0", 0, 1.5]] as const) {
      const intervals = played.motion.relations.filter(({ statement }) => statement.path.at(-1) === name).map(({ interval }) => interval);
      assert.deepEqual(intervals, [{ start, end }], name);
    }
    const tip = (second: number) => played.frame("arm", "tip", second).position;
    assertNear(distanceOf(tip(0.5), tip(0)), 0, "still at pass start");
    assert.ok(distanceOf(tip(0.75), tip(0)) > 0.02);
    for (const second of [1, 1.15]) assertNear(distanceOf(tip(second), place), 0, "contact after waiting");
  });

  test("a repeated balance bears weight only over the middle half of each pass", () => {
    const played = playActs({
      seconds: 2, bodies: [placeBox({ id: "box", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, at: { x: 0, y: 0.05, z: 0 } })],
      statements: [AutoMovieMotionPassage.repeat({
        id: "bears", from: STAGE_START, period: { least: 1, most: 1 }, count: 2,
        parts: [{
          id: "sole", phase: 0, overlap: 0, joints: [], positions: [],
          contacts: [{ a: worldAt(ORIGIN), b: onPart("box", "bottom"), from: 0, to: 1, sets: null }],
          balanced: [{ bodies: ["box"], from: 1, to: 3, of: 4 }],
        }],
      })],
    });
    const answers = played.report.statements.filter(({ statement }) => statement.path.at(-1) === "soleBalance0").flatMap(({ answers }) => answers);
    for (const start of [0.25, 1.25]) {
      let through = start;
      for (const { interval, outcome } of answers.filter(({ interval }) => Math.floor(interval.start) === Math.floor(start))) {
        assert.equal(outcome.type, "met");
        assert.equal(interval.start, through);
        through = interval.end;
      }
      assert.equal(through, start + 0.5);
    }
  });

  test("an end that hangs sets out with the act, and later where it let go", (): void => {
    const place: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0.65 };
    const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { ...place, y: 0.3 } });
    const played = playActs({
      seconds: 2.6, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionPassage.steps({
        id: "taps", from: { ...STAGE_START, offset: 0.6 }, period: { least: 1, most: 1 }, count: 2, balanced: [], shift: null, beside: [], carrier: null,
        ends: [{
          id: "tip", phase: 0, limb: null, hangs: true,
          contacts: [{
            a: onPart("table", "top"), b: onPart("arm", "tip"), from: 0.5, to: 0.7, begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 },
            hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          }],
        }],
      })],
    });
    const tip = (second: number): IAutoMovieVector3 => played.frame("arm", "tip", second).position;
    for (const second of [0.2, 0.4, 0.6]) assertNear(distanceOf(tip(second), tip(0)), 0, `it waits at ${second}`);
    for (const side of ["left", "right"] as const) {
      const arm = played.reader.read({ second: 0.6, side, rates: true }).bodies[1];
      assert.ok(arm?.type === "present" && arm.rates);
      assertNear(distanceOf(played.frame("arm", "tip", 0.6, side).position, tip(0)), 0, "swing departure", 0.001);
      for (const rate of arm.rates) assertNear(rate, 0, "swing starts from rest", 0.01);
    }
    assert.ok(distanceOf(tip(0.85), tip(0)) > 0.02, "it is on its way in the middle of the first swing");
    for (const second of [1.1, 1.2, 1.29, 2.1, 2.2, 2.29]) assertNear(distanceOf(tip(second), place), 0, `tip at ${second}`);
    assert.ok(tip(1.7).y > place.y + 0.005, "it is lifted in the middle of the second swing");
  });

  test("a limb comes to its values over a ramp and has them in every pass", (): void => {
    // The tip meets the table in the pose that the arm has but for its turn, so the contact corrects nothing.
    const { y, z } = reacherTip(0.5, { turn: 20, lift: 40, bend: -80 });
    const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.6, y: y / 2, z: 0.2 }, mass: null, at: { x: 0, y: y / 2, z } });
    const values = [{ of: "turn", value: 20 }] as const;
    const played = playActs({
      seconds: 3, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionPassage.steps({
        id: "taps", from: STAGE_START, period: { least: 1, most: 1 }, count: 3, balanced: [], shift: null, beside: [], carrier: null,
        ends: [{
          id: "tip", phase: 0, hangs: true, limb: { body: "arm", pace: { type: "keyed" }, ramp: 0.3, keys: [{ share: 0, values }, { share: 1, values }] },
          contacts: [{
            a: onPart("table", "top"), b: onPart("arm", "tip"), from: 0.5, to: 0.7, begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 },
            // The place across is open, so nothing but the base says how far the arm is turned.
            hold: { x: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          }],
        }],
      })],
    });
    assertNear(played.value("arm", "turn", 0), 0, "it begins where it was", 0.01);
    for (const second of [0.3, 0.6, 1.6, 2.6]) assertNear(played.value("arm", "turn", second), 20, `turn at ${second}`, 1);
  });

  test("a jump brings one slider to a named place and the other to its own base before takeoff", () => {
    const walker = placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 });
    assert.ok(walker.rig.type === "rig" && walker.start);
    const sliders = ["gauge", "flag"];
    // An unlisted coordinate would begin at the first key of its base.
    const start = { ...walker.start, values: [
      ...(walker.start.values ?? []), ...sliders.map((id) => ({ of: id + "Slide", axis: "across", value: 0 })),
    ] };
    const rig: IAutoMovieRig = {
      ...walker.rig,
      links: [...walker.rig.links, ...sliders.map((id) => ({
        id, mass: { mass: 0, centre: ORIGIN, moments: ORIGIN, products: ORIGIN }, solids: [],
      }))],
      joints: [...(walker.rig.joints ?? []), ...sliders.map((id) => ({
        id: id + "Slide", parent: "trunk", child: id, frame: { position: ORIGIN, rotation: { ...ORIGIN, w: 1 } },
        motion: { type: "axes" as const, axes: [{
          id: "across", motion: "slide" as const, direction: { ...ORIGIN, x: 1 }, rest: 0, range: { least: -0.1, most: 0.1 },
        }] },
      }))],
    };
    const feet = walkerHips(4).map((hip, i) => ({ a: spot(hip.x, hip.z), b: onPart("walker", "foot" + i) }));
    const played = playActs({
      seconds: 1.8, bodies: [ground, { ...walker, rig, start }],
      statements: [AutoMovieMotionPassage.jump({
        id: "jump", from: STAGE_START, leaves: feet, lands: feet, crouches: 0.45, pushes: 0.25, flies: 0.3, lasts: null,
        low: {
          root: { frame: onPart("walker"), in: { type: "world" }, place: { ...ORIGIN, y: 0.42 }, facing: 0, spread: { distance: 0.01, angle: 1 } },
          named: [{ frame: onPart("walker", "gauge"), in: onPart("walker"), place: { x: 0.045 }, spread: { distance: 0.001, angle: 1 } }],
          joints: [{ body: "walker", ramp: 0.3, pace: { type: "keyed" }, keys: [{ before: 0, values: [{ of: "flagSlide", axis: "across", value: -0.035 }] }] }],
          free: [],
        },
        air: { ...UNSTATED, share: 0.5 }, turns: null,
      })],
    }, landingTrace);
    const low = played.second("jump/low");
    assertNear(low, 0.45, "bottom of crouch");
    for (const [joint, target] of [["gaugeSlide", 0.045], ["flagSlide", -0.035]] as const) {
      assertNear(played.value("walker", joint, 0), 0, joint + " begins at rest", 0.001);
      assertNear(played.value("walker", joint, low), target, joint + " at takeoff preparation", 0.001);
    }
  });

  test("the time in the air gives the height of a jump", (): void => {
    const hips: readonly IAutoMovieVector3[] = walkerHips(4);
    const feet = (z: number) => hips.map((hip, leg) => ({ a: spot(hip.x, hip.z + z), b: onPart("walker", `foot${leg}`) }));
    const at = (y: number, z: number) => ({ frame: onPart("walker"), in: { type: "world" as const }, place: { x: 0, y, z }, facing: 0, spread: { distance: 0.01, angle: 1 } });
    const played = playActs({
      seconds: 2, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionPassage.jump({
        id: "jumps", from: STAGE_START, leaves: feet(0), lands: feet(0.3), crouches: 0.4, pushes: 0.25, flies: 0.4, lasts: null,
        low: { ...UNSTATED, root: at(0.4, 0) }, air: { ...UNSTATED, share: 0.3 }, turns: null,
      })],
    }, landingTrace);
    const off = played.second("jumps/leave");
    const on = played.second("jumps/land");
    const air = played.second("jumps/air");
    assertNear(air, off + (on - off) * 0.3, "the airborne pose keeps its share of the flight");
    const start = played.frame("walker", null, off).position;
    const finish = played.frame("walker", null, on, "left").position;
    const duration = on - off;
    const launch = (finish.y - start.y) / duration + 9.81 * duration / 2;
    for (const [second, groundSide] of [[off, "left"], [on, "right"]] as const) {
      const measured = velocityAt(played, "walker", null, second, groundSide);
      const grounded = played.reader.read({ second, side: groundSide, rates: true }).bodies[1];
      assert.ok(grounded?.type === "present" && grounded.velocities);
      const [x, y, z] = grounded.velocities;
      assertNear(distanceOf({ x: x!, y: y!, z: z! }, measured), 0, "grounded trunk speed", 0.001);
      for (let leg = 0; leg < 4; ++leg)
        assertNear(distanceOf(velocityAt(played, "walker", `foot${leg}`, second, groundSide), ORIGIN), 0, "planted foot", 0.001);
      const airSide = groundSide === "left" ? "right" : "left";
      const flying = velocityAt(played, "walker", null, second, airSide);
      const change = groundSide === "left" ? flying.y - measured.y : measured.y - flying.y;
      assert.ok(change >= -0.001, `downward contact impulse at ${second}: ${change} m/s`);
    }
    for (const [second, side] of [[off, "right"], [air, "left"], [air, "right"], [on, "left"]] as const) {
      const state = played.reader.read({ second, side, rates: true }).bodies[1];
      assert.ok(state?.type === "present" && state.velocities);
      const [x, y, z] = state.velocities;
      assertNear(x!, (finish.x - start.x) / duration, "lateral speed", 0.001);
      assertNear(y!, launch - 9.81 * (second - off), "vertical speed", 0.001);
      assertNear(z!, (finish.z - start.z) / duration, "forward speed", 0.001);
    }
    for (const second of [off, air, on]) {
      const before = played.frame("walker", null, second, "left");
      const after = played.frame("walker", null, second, "right");
      assert.ok(AutoMovieGeometryTolerance.withinPosition(before.position, after.position, HEIGHT));
      assert.ok(AutoMovieGeometryTolerance.withinRotation(before.rotation, after.rotation));
    }
    const firstY = played.frame("walker", null, off).position.y;
    const lastY = played.frame("walker", null, on, "left").position.y;
    assertNear(
      played.frame("walker", null, air).position.y,
      firstY + (lastY - firstY) * 0.3 + (9.81 * (air - off) * (on - air)) / 2,
      "the trunk follows gravity between the two actual contacts",
    );
    assertNear(played.second("jumps/air"), 0.77, `the pose in the air ${flightClock(played)}`);
    assertNear(played.second("jumps/leave"), 0.65, "leave");
    assertNear(played.second("jumps/land"), 1.05, "land");
    assertNear(played.frame("walker", null, 0.4).position.y, 0.4, "low", 0.011);
    const leave: IAutoMovieVector3 = played.frame("walker", null, 0.65).position;
    const land: IAutoMovieVector3 = played.frame("walker", null, 1.05).position;
    // All mass is in the trunk, so its middle flies on a parabola.
    for (const share of [0.25, 0.5, 0.75]) {
      const { y } = played.frame("walker", null, 0.65 + 0.4 * share).position;
      assertNear(y, leave.y + share * (land.y - leave.y) + (9.81 * (0.4 * 0.4) * share * (1 - share)) / 2, `height at ${share}`);
    }
    feet(0.3).forEach((_, leg): void => {
      const hip: IAutoMovieVector3 | undefined = hips[leg];
      assert.ok(hip);
      for (const second of [1.05, 1.5, 2]) assertNear(distanceOf(played.frame("walker", `foot${leg}`, second).position, { x: hip.x, y: 0, z: hip.z + 0.3 }), 0, `foot ${leg} at ${second}`);
    });
  });

  test("a jump that states no landing keeps its clock and only falls from its leave on", (): void => {
    const places: readonly IAutoMovieVector3[] = walkerHips(4).map(({ x, z }) => ({ x, y: 0, z }));
    // The places are in the world, so there is no ground that it could fall on.
    const played = playActs({
      seconds: 1.05, bodies: [placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionPassage.jump({
        id: "hops", from: STAGE_START, leaves: places.map((place, leg) => ({ a: worldAt(place), b: onPart("walker", `foot${leg}`) })), lands: [],
        crouches: 0.3, pushes: 0.2, flies: 0.35, lasts: 0.2,
        low: { ...UNSTATED, root: { frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: 0.42, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } } },
        air: { ...UNSTATED, share: 0.5 }, turns: null,
      })],
    });
    for (const [name, second] of [["low", 0.3], ["leave", 0.5], ["air", 0.675], ["land", 0.85], ["end", 1.05]] as const) assertNear(played.second(`hops/${name}`), second, name);
    places.forEach((place, leg): void => assertNear(distanceOf(played.frame("walker", `foot${leg}`, 0.4).position, place), 0, `foot ${leg} bears it until it leaves`));
    // All mass is in the trunk. Whatever speed it leaves with, weight alone bends its way, also behind the landing.
    const height = (second: number): number => played.frame("walker", null, second, "left").position.y;
    const leave: number = played.frame("walker", null, 0.5).position.y;
    for (const span of [0.35, 0.55]) assertNear(height(0.5 + span / 2), (leave + height(0.5 + span)) / 2 + (9.81 * span * span) / 8, `weight over ${span} s`);
  });

  test("a course flies wherever nothing bears the body, and has its poses at the named beats", (): void => {
    const hips: readonly IAutoMovieVector3[] = walkerHips(4);
    const stands = (z: number, from: string, to: string | null, sets: string | null) =>
      hips.map((hip, leg) => ({ a: spot(hip.x, hip.z + z), b: onPart("walker", `foot${leg}`), from, to, sets }));
    const low = (z: number) => ({ frame: onPart("walker"), in: { type: "world" as const }, place: { x: 0, y: 0.4, z }, facing: 0, spread: { distance: 0.01, angle: 1 } });
    const beat = (name: string, arrives: number) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });
    const played = playActs({
      seconds: 2.4, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionPassage.course({
        id: "hops", from: STAGE_START, balanced: [{ bodies: ["walker"], from: "begin", to: "crouched" }],
        contacts: [...stands(0, "begin", "leaves", null), ...stands(0.15, "lands", "leaves again", "leaves"), ...stands(0.3, "lands again", null, "leaves again")],
        beats: [
          { ...beat("crouched", 0.4), root: low(0), sets: "begin" }, beat("leaves", 0.25), beat("lands", 0.3),
          { ...beat("crouched again", 0.3), root: low(0.15), sets: "lands" }, beat("leaves again", 0.25), beat("lands again", 0.3), beat("stands", 0.4),
        ],
      })],
    }, supportTrace);
    const seconds = { crouched: 0.4, leaves: 0.65, lands: 0.95, "crouched again": 1.25, "leaves again": 1.5, "lands again": 1.8, stands: 2.2, end: 2.2 };
    for (const [name, second] of Object.entries(seconds)) assertNear(played.second(`hops/${name}`), second, name);
    for (const second of [0.4, 1.25]) assertNear(played.frame("walker", null, second).position.y, 0.4, `low at ${second}`, 0.011);
    for (const from of [0.65, 1.5]) {
      const [leave, middle, land] = [from, from + 0.15, from + 0.3].map((second) => played.frame("walker", null, second).position);
      assertNear(middle!.y, (leave!.y + land!.y) / 2 + (9.81 * (0.3 * 0.3)) / 8, `height of the flight from ${from}`);
      for (const [time, side, sign] of [[from, "right", 1], [from + 0.3, "left", -1]] as const) {
        const frame = played.frame("walker", null, time, side);
        const other = played.frame("walker", null, time, side === "left" ? "right" : "left");
        assertNear(distanceOf(frame.position, other.position), 0, "joined position", 0.001);
        const state = played.reader.read({ second: time, side, rates: true }).bodies[1];
        assert.ok(state?.type === "present" && state.velocities);
        assertNear(state.velocities[1]!, (land!.y - leave!.y) / 0.3 + sign * 9.81 * 0.15, "flight speed", 0.01);
      }
    }
    hips.forEach((hip, leg): void => {
      for (const [second, z] of [[0.3, 0], [0.95, 0.15], [1.4, 0.15], [1.8, 0.3], [2.4, 0.3]] as const)
        assertNear(distanceOf(played.frame("walker", `foot${leg}`, second).position, { x: hip.x, y: 0, z: hip.z + z }), 0, `foot ${leg} at ${second}`);
    });
  });

  test.each([false, true])("a body that is to jump stands still until the act begins (fixed %s)", (fixed): void => {
    const [first, ...others] = walkerHips(4).map((hip, leg) => ({ a: spot(hip.x, hip.z), b: onPart("walker", `foot${leg}`) }));
    assert.ok(first);
    const at = (offset: number, duration: number) => fixed ? { ...STAGE_START, offset } : duration;
    const played = playActs({
      seconds: 1.6, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [
        AutoMovieMotionContact.bear({ id: "stands", from: STAGE_START, ends: [first, ...others], lasts: at(0.6, 0.6), balanced: [], pose: UNSTATED }),
        AutoMovieMotionPassage.jump({
          id: "jumps", from: { type: "instant", id: "stands/end" }, leaves: [first, ...others], lands: [first, ...others],
          crouches: at(1, 0.4), pushes: at(1.25, 0.25), flies: at(1.45, 0.2), lasts: null,
          low: { ...UNSTATED, root: { frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: 0.4, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } } },
          air: { ...UNSTATED, share: 0.5 }, turns: null,
        }),
      ],
    });
    for (const second of [0.2, 0.4, 0.6]) assertNear(played.frame("walker", null, second).position.y, HEIGHT, `it stands at ${second}`);
    assertNear(played.frame("walker", null, 1).position.y, 0.4, "low", 0.011);
    const details = flightClock(played, { fixed, begin: 0.6, low: 1, leave: 1.25, land: 1.45 });
    assertNear(played.second("stands/end"), 0.6, `the first hold lasts until the jump ${details}`);
    assertNear(played.second("jumps/begin"), 0.6, "the jump begins when the hold ends");
    assertNear(played.second("jumps/low"), 1, "the crouch has its whole approach");
    assertNear(played.second("jumps/leave"), 1.25, "the jump leaves after the push");
    assertNear(played.second("jumps/land"), 1.45, "the delayed jump lands");
  });

  for (const phase of ["crouch", "release", "both"] as const)
    for (const [wait, distance, flight] of [[0, 0.3, 0.4], [0.6, 0, 0.2]] as const)
      test.each(phase === "release" ? [false, true] : [false])(`the declared pitch at ${phase} keeps the grounded and free intervals (${wait}, fixed %s)`, (fixed): void => {
        const feet = (z: number) => walkerHips(4).map((hip, leg) => ({ a: spot(hip.x, hip.z + z), b: onPart("walker", `foot${leg}`) }));
        const [first, ...others] = feet(0);
        assert.ok(first);
        const open = { type: "open" as const };
        const at = (offset: number, duration: number) => fixed ? { ...STAGE_START, offset } : duration;
        const { played, errors } = drawActs({
          seconds: wait > 0 ? 1.6 : 2,
          bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
          statements: [
            ...(wait > 0 ? [AutoMovieMotionContact.bear({
              id: "stands", from: STAGE_START, ends: [first, ...others], lasts: at(wait, wait), balanced: [], pose: UNSTATED,
            })] : []),
            AutoMovieMotionPassage.jump({
              id: "jumps", from: wait > 0 ? { type: "instant", id: "stands/end" } : STAGE_START,
              leaves: feet(0), lands: feet(distance), crouches: at(wait + 0.4, 0.4),
              pushes: at(wait + 0.65, 0.25), flies: at(wait + 0.65 + flight, flight), lasts: null,
              low: {
                ...UNSTATED,
                root: { frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: 0.4, z: 0 },
                  facing: 0, ...(phase === "release" ? {} : { leans: 0 }), spread: { distance: 0.01, angle: 1 } },
              },
              air: {
                ...UNSTATED, share: wait > 0 ? 0.5 : 0.3,
                free: phase === "crouch" ? [] : [{
                  type: "goal", id: "upright", when: { type: "moment", at: { type: "instant", id: "jumps/leave" } },
                  aim: { type: "frame", frame: onPart("walker"), in: { type: "world" },
                    hold: { x: open, y: open, z: open, turnX: { type: "held", value: 0 }, turnY: open, turnZ: open } },
                }],
              },
              turns: null,
            }),
          ],
        });
        const details = flightClock(played, {
          fixed, begin: wait, low: wait + 0.4, leave: wait + 0.65, land: wait + 0.65 + flight,
        });
        assert.deepEqual(errors, [], errors.length ? [traceLegLimit(played, "walker", "thigh0", ["foot0"], ["knee0"]), details, landingTrace(played), traceActFailure(played)].join("\n") : details);
        assertNear(played.second("jumps/begin"), wait, details);
        assertNear(played.second("jumps/low"), wait + 0.4, details);
        assertNear(played.second("jumps/leave"), wait + 0.65, details);
        assertNear(played.second("jumps/land"), wait + 0.65 + flight, details);
        for (const [tag, name] of [["crouch", "low"], ["release", "leave"]] as const) {
          if (phase !== "both" && phase !== tag) continue;
          const q = played.frame("walker", null, played.second(`jumps/${name}`)).rotation;
          assertNear(2 * AutoMovieGeometryMath.atan2(q.x, q.w) * 180 / Math.PI, 0, details, 1);
        }
      });

  // The feet state that all their turns are open. A hold of the author counts in place of that.
  test.each<[string, { readonly hold?: IAutoMovieDirections }]>([
    ["what its feet state", {}],
    ["a stated hold", { hold: { turnX: { type: "open" }, turnZ: { type: "open" } } }],
  ])("a body turns on its ends without a step, by %s", (_, held): void => {
    const hips: readonly IAutoMovieVector3[] = walkerHips(4);
    const played = playActs({
      seconds: 1, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionPassage.turn({
        id: "turns", from: STAGE_START, arrives: 1, balanced: ["walker"], pivots: hips.map((hip, leg) => ({ a: spot(hip.x, hip.z), b: onPart("walker", `foot${leg}`), ...held })),
        faces: { frame: onPart("walker"), in: { type: "world" }, facing: 12, spread: { distance: 0.01, angle: 0.5 } },
      })],
    });
    const { rotation } = played.frame("walker", null, 1, "left");
    assertNear((2 * AutoMovieGeometryMath.atan2(rotation.y, rotation.w) * 180) / Math.PI, 12, "facing", 0.51);
    hips.forEach((hip, leg): void => {
      for (const second of [0.3, 0.6, 1]) assertNear(distanceOf(played.frame("walker", `foot${leg}`, second, "left").position, { x: hip.x, y: 0, z: hip.z }), 0, `foot ${leg} at ${second}`);
    });
  });

  test("what sits on a carrier goes with it", (): void => {
    const played = playActs({
      seconds: 2,
      bodies: [
        placeBox({ id: "cart", half: { x: 0.3, y: 0.1, z: 0.4 }, mass: 30, at: { x: 0, y: 0.1, z: 0 } }),
        placeBox({ id: "rider", half: { x: 0.1, y: 0.2, z: 0.1 }, mass: 5, at: { x: 0, y: 0.4, z: 0 } }),
      ],
      statements: [AutoMovieMotionPassage.ride({
        id: "rides", from: STAGE_START, seats: [{ a: onPart("cart", "top"), b: onPart("rider", "bottom") }], lasts: null, balanced: [], pose: UNSTATED,
        carrier: {
          pace: { type: "eased" },
          // The way leads aside by half of what it leads ahead, and the cart keeps facing ahead.
          course: { type: "points", frame: onPart("cart"), in: { type: "world" }, points: [{ place: { x: 0.5, y: 0.1, z: 1 } }], attitude: { type: "along", axis: { x: Math.sqrt(0.2), y: 0, z: Math.sqrt(0.8) }, upright: { x: 0, y: 1, z: 0 } } },
        },
      })],
    });
    assertNear(distanceOf(played.frame("cart", null, 2).position, { x: 0.5, y: 0.1, z: 1 }), 0, "cart");
    for (const second of [0, 0.6, 1.2, 2]) {
      const { x, y, z } = played.frame("cart", null, second).position;
      assertNear(distanceOf(played.frame("rider", null, second).position, { x, y: y + 0.3, z }), 0, `rider at ${second}`);
    }
  });

  test("steps covers end symmetries", (): void => {
    const twinRig: IAutoMovieRig = {
      type: "rig", id: "twinSlide",
      links: [
        { id: "base", mass: null, solids: [] },
        { id: "leftFoot", mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] },
        { id: "rightFoot", mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] },
      ],
      joints: [
        { id: "left", parent: "base", child: "leftFoot", frame: { position: { x: -0.1, y: 0.1, z: 0 }, rotation: STILL }, motion: { type: "axes", axes: [{ id: "down", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: { least: 0, most: 0.2 }, rest: 0 }] } },
        { id: "right", parent: "base", child: "rightFoot", frame: { position: { x: 0.1, y: 0.1, z: 0 }, rotation: STILL }, motion: { type: "axes", axes: [{ id: "down", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: { least: 0, most: 0.2 }, rest: 0 }] } },
      ],
      sites: [
        { id: "leftTip", surface: { type: "point" }, on: { type: "link", id: "leftFoot", frame: { position: ORIGIN, rotation: STILL } } },
        { id: "rightTip", surface: { type: "point" }, on: { type: "link", id: "rightFoot", frame: { position: ORIGIN, rotation: STILL } } },
      ],
      symmetries: [{
        id: "mirror",
        map: { type: "mirror", point: ORIGIN, normal: { x: 1, y: 0, z: 0 } },
        parts: [{ from: "leftFoot", to: "rightFoot" }, { from: "rightFoot", to: "leftFoot" }, { from: "left", to: "right" }, { from: "right", to: "left" }, { from: "leftTip", to: "rightTip" }, { from: "rightTip", to: "leftTip" }],
        values: [],
      }],
    };
    const stand = {
      a: spot(-0.1, 0), b: onPart("twin", "leftTip"), from: 0.2, to: 0.4,
      begin: { over: 0, clear: 0.02 }, end: { over: 0, clear: 0.02 },
      hold: { turnX: { type: "open" as const }, turnY: { type: "open" as const }, turnZ: { type: "open" as const } },
    };
    const mirrored = playActs({
      seconds: 2.8,
      bodies: [ground, { id: "twin", rig: twinRig, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } }],
      statements: [AutoMovieMotionPassage.steps({
        id: "taps", from: STAGE_START, period: { least: 1, most: 1 }, count: 2, balanced: [], shift: null, beside: [], carrier: null,
        ends: [
          { id: "left", phase: 0, limb: null, hangs: true, contacts: [stand] },
          // A symmetry names the other part of the body. A place in the world is not mirrored with it.
          { id: "right", phase: 0.5, symmetries: [{ body: "twin", symmetry: "mirror" }], limb: null, hangs: true, contacts: [{ ...stand, a: spot(0.1, 0) }] },
        ],
      })],
    });
    assertNear(mirrored.frame("twin", "leftTip", 0.3).position.y, 0, "left tip touches at 0.3");
    assertNear(mirrored.frame("twin", "rightTip", 0.8).position.y, 0, "mirrored right tip touches at 0.8");
  });

  test("steps reports the unreachable tip contact", (): void => {
    const target = { x: 2, y: 0.6, z: 0.65 };
    const table = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { ...target, y: 0.3 } });
    const missed = drawActs({
      seconds: 1.5, bodies: [ground, placeReacher({ id: "arm", length: 0.4, at: ORIGIN }), table,
        placeReacher({ id: "other", length: 0.5, at: { ...ORIGIN, x: 2 } })],
      statements: [AutoMovieMotionPassage.steps({
        id: "farStep", from: STAGE_START, period: { least: 1, most: 1 }, count: 1, balanced: [], shift: null, beside: [], carrier: null,
        ends: [{
          id: "tip", phase: 0, limb: null, hangs: true,
          contacts: [{ a: spot(0, 3), b: onPart("arm", "tip"), from: 0.3, to: 0.6, hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
        }],
      }), AutoMovieMotionPassage.steps({
        id: "nearStep", from: STAGE_START, period: { least: 1, most: 1 }, count: 1, balanced: [], shift: null, beside: [], carrier: null,
        ends: [{
          id: "tip", phase: 0, limb: null, hangs: true,
          contacts: [{ a: onPart("table", "top"), b: onPart("other", "tip"), from: 0.8, to: 1,
            hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
        }],
      })],
    });
    assertMissed(missed, "m", "farStep/way/pass/tip0");
    const { played } = missed;
    const far = played.frame("arm", "tip", 0.45).position;
    // The two 0.4 m links start at a fixed pivot 0.6 m above the floor.
    assert.ok(distanceOf(far, { x: 0, y: 0, z: 3 }) >= AutoMovieGeometryMath.hypot(3, 0.6) - 0.8);
    assert.ok(missed.errors.some(({ kind, reason }) => kind === "missed" && reason.includes("farStep/way/pass/tip0")));
    for (const side of ["left", "right"] as const) {
      assertNear(distanceOf(played.frame("other", "tip", 0.9, side).position, target), 0, "independent contact", 0.001);
      assert.ok(played.frame("other", "tip", 0, side).position.z > target.z + 0.1);
    }
    assert.deepEqual([...missed.errors, ...missed.warnings].filter(({ reason }) => reason.includes("nearStep")), []);
  });

  test("repeat covers part symmetries and named frames of a position", (): void => {
    const twinRig: IAutoMovieRig = {
      type: "rig", id: "twinTurn",
      links: [
        { id: "base", mass: null, solids: [] },
        { id: "leftBar", mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] },
        { id: "rightBar", mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] },
      ],
      joints: [
        { id: "left", parent: "base", child: "leftBar", frame: { position: ORIGIN, rotation: STILL }, motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] } },
        { id: "right", parent: "base", child: "rightBar", frame: { position: ORIGIN, rotation: STILL }, motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] } },
      ],
      symmetries: [{
        id: "mirror",
        map: { type: "mirror", point: ORIGIN, normal: { x: 1, y: 0, z: 0 } },
        parts: [{ from: "leftBar", to: "rightBar" }, { from: "rightBar", to: "leftBar" }, { from: "left", to: "right" }, { from: "right", to: "left" }],
        values: [{ coordinate: { of: "left" }, factor: -1, offset: 0 }, { coordinate: { of: "right" }, factor: -1, offset: 0 }],
      }],
    };
    const played = playActs({
      seconds: 2.8,
      bodies: [
        { id: "twin", rig: twinRig, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } },
        placeReacher({ id: "arm", length: 0.5, at: { x: 2, y: 0, z: 0 } }),
      ],
      statements: [AutoMovieMotionPassage.repeat({
        id: "cycles", from: STAGE_START, period: { least: 1, most: 1 }, count: 2,
        parts: [
          {
            id: "left", phase: 0, overlap: 0, contacts: [], joints: [],
            positions: [{ name: "leftOut", share: 0.5, root: null, named: [{ frame: onPart("arm", "tip"), in: { type: "world" }, place: { x: 2, y: 0.7, z: 0.65 }, spread: { distance: 0.01, angle: 1 } }], bends: [{ coordinate: { body: "twin", of: "left" }, value: 25 }] }],
          },
          {
            id: "right", phase: 0.5, overlap: 0, symmetries: [{ body: "twin", symmetry: "mirror" }], contacts: [], joints: [],
            positions: [{ name: "rightOut", share: 0.5, root: null, named: [], bends: [{ coordinate: { body: "twin", of: "left" }, value: 25 }] }],
          },
        ],
      })],
    });
    assertNear(played.value("twin", "left", 0.5), 25, "left bend at 0.5", 0.5);
    assertNear(played.value("twin", "right", 1), -25, "mirrored right bend at 1", 0.5);
    assertNear(distanceOf(played.frame("arm", "tip", 0.5).position, { x: 2, y: 0.7, z: 0.65 }), 0, "named frame met at 0.5", 0.005 * 0.5);
  });

  test("repeat reports the unreachable named frame", (): void => {
    const missed = drawActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.4, at: ORIGIN })],
      statements: [AutoMovieMotionPassage.repeat({
        id: "impossible", from: STAGE_START, period: { least: 1, most: 1 }, count: 1,
        parts: [{
          id: "reach", phase: 0, overlap: 0, contacts: [], joints: [],
          positions: [{ name: "far", share: 0.5, root: null, named: [{ frame: onPart("arm", "tip"), in: { type: "world" }, place: { x: 0, y: 0.7, z: 3 }, spread: { distance: 0.01, angle: 1 } }], bends: [] }],
        }],
      })],
    });
    const path = "impossible/way/pass/named0far";
    assertMissed(missed, "m", path);
    const answer = missed.played.report.statements.find(({ statement }) => statement.path.join("/") === path)
      ?.answers.find(({ part }) => part === "z");
    assert.ok(answer && (answer.outcome.type === "nearest" || answer.outcome.type === "impossible"));
    const actual = missed.played.frame("arm", "tip", 0.5).position.z;
    assert.ok(actual <= 0.8 && actual > 0.7);
    assertNear(answer.outcome.remains.value, 3 - actual, "unreachable z", 0.001);
  });

  /** An airborne turn must release every foot and recover each planted site at landing. */
  function checkTurn(
    played: ReturnType<typeof playActs>, count: number, legs: number, departure: "jumps/way/leaves" | "holds/way/bears",
  ): void {
    const moments = ["begin", "low", "leave", "air", "land", "end"].map((name) => "jumps/" + name);
    assertEventOrder(played, moments);
    const hips = walkerHips(legs);
    const leave = played.second("jumps/leave");
    const land = played.second("jumps/land");
    const end = played.second("jumps/end");
    const inspect = (second: number, side: "left" | "right", path: string | null) => {
      const sample = played.reader.read({ second, side });
      const active = Array.from(sample.relations, (i) => played.motion.relations[i]!.statement.path.join("/")).sort();
      assert.deepEqual(active, path === null ? [] : hips.map((_, leg) => path + leg), `contacts at ${second} on the ${side}`);
      if (path === null) return;
      const pose = played.pose("walker", sample);
      for (const [leg, place] of hips.entries())
        assertNear(distanceOf(pose("foot" + leg).position, place), 0, `${path}${leg} at ${second} on the ${side}`, 0.001);
    };
    inspect(0, "right", departure);
    inspect(played.second("jumps/low"), "right", departure);
    inspect(leave, "left", departure);
    inspect(leave, "right", null);
    inspect(played.second("jumps/air"), "right", null);
    inspect(land, "left", null);
    inspect(land, "right", "jumps/way/lands");
    inspect((land + end) / 2, "right", "jumps/way/lands");
    inspect(end, "left", "jumps/way/lands");
    inspect(end, "right", null);
    assertTurn(played, "jumps/way/turns", land);
    // Only the vertical component of the landing rotation vector is held.
    const { x, y, z, w } = played.frame("walker", null, land, "left").rotation;
    const length = AutoMovieGeometryMath.hypot(x, y, z);
    const angle = 2 * AutoMovieGeometryMath.atan2(length, Math.abs(w)) * 180 / Math.PI;
    assertNear(length === 0 ? 0 : angle * y / length, 0, "landing turn about Y", 0.5);
    // A full turn has the same two endpoint attitudes as no turn.
    for (const [second, degrees] of [[0.6, 90], [0.8, -90]] as const) {
      const q = played.frame("walker", null, second).rotation;
      const yaw = AutoMovieGeometryMath.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.x * q.x + q.y * q.y)) * 180 / Math.PI;
      assertNear(yaw, degrees * count, `yaw at ${second} s`, 1);
    }
  }

  for (const count of [-1, 0, 1] as const)
    for (const clock of ["fixed", "preferred"] as const)
      test(`an unsupported turn keeps its flight and landing clocks (${count}, ${clock})`, (): void => {
        const legs = count === 0 ? { legs: 4 } : TURNER;
        const feet = walkerHips(legs.legs).map((hip, leg) => ({ a: spot(hip.x, hip.z), b: onPart("walker", `foot${leg}`) }));
        const timing = (offset: number, duration: number) => clock === "fixed" ? { ...STAGE_START, offset } : duration;
        const jump = AutoMovieMotionPassage.jump({
          id: "jumps", from: STAGE_START, leaves: feet, lands: feet,
          crouches: timing(0.3, 0.3), pushes: timing(0.5, 0.2), flies: timing(0.9, 0.4), lasts: timing(1.4, 0.5),
          low: {
            ...UNSTATED,
            root: { frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: 0.42, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } },
          },
          air: { ...UNSTATED, share: 0.5 },
          turns: { frame: onPart("walker"), in: { type: "world" }, axis: { x: 0, y: 1, z: 0 }, count, hold: { turnY: { type: "held", value: 0 } } },
        });
        const leave = at("@Passage/leave");
        const land = at("@Passage/land");
        for (const [name, source, offset, duration] of [
          ["low", "begin", 0.3, 0.3], ["leave", "low", 0.5, 0.2], ["land", "leave", 0.9, 0.4], ["end", "land", 1.4, 0.5],
        ] as const) {
          const after = at("@Passage/" + source);
          assert.deepEqual(findStatement(jump, name, "instant").bounds, clock === "fixed"
            ? [{ after, least: 0 }, { after: { ...STAGE_START, offset }, least: 0, most: 0 }]
            : [{ after, least: 0, prefers: duration }], name);
        }
        for (const [leg, { a, b }] of feet.entries()) {
          const departure = findStatement(jump, "way/leaves" + leg, "relation");
          const landing = findStatement(jump, "way/lands" + leg, "relation");
          assert.deepEqual(departure.during, { type: "interval", from: at("@Passage/begin"), to: leave });
          assert.deepEqual(landing.during, { type: "interval", from: land, to: at("@Passage/end") });
          assert.deepEqual(landing.begin, { over: 0, approach: { from: leave } });
          for (const relation of [departure, landing]) {
            assert.deepEqual(relation.a, a);
            assert.deepEqual(relation.b, facing(b));
          }
        }
        assert.deepEqual(findStatement(jump, "air", "instant").bounds, [
          { after: { type: "between", from: leave, to: land, share: 0.5 }, least: 0, most: 0 },
        ]);
        const turn = findStatement(jump, "way/turns", "goal");
        assert.deepEqual(turn.when, { type: "moment", at: land });
        assert.deepEqual(turn.approach, { from: leave });
        assert.equal(turn.aim.type, "frame");
        assert.deepEqual(turn.aim.frame, onPart("walker"));
        assert.deepEqual(turn.aim.in, { type: "world" });
        assert.deepEqual(turn.aim.turns, { axis: { x: 0, y: 1, z: 0 }, count });
        assert.deepEqual(turn.aim.hold?.turnY, { type: "held", value: 0 });
        const { played, errors } = drawActs({
          seconds: 2, bodies: [ground, placeWalker({ id: "walker", ...legs, height: HEIGHT, speed: 0 })],
          statements: [jump],
        });
        const details: string = flightClock(played);
        assert.deepEqual(errors, [], errors.length ? [traceLegLimit(played, "walker", "thigh0", ["foot0"], ["knee0"]), details, landingTrace(played), traceActFailure(played)].join("\n") : details);
        for (const [name, expected] of [["low", 0.3], ["leave", 0.5], ["air", 0.7], ["land", 0.9], ["end", 1.4]] as const)
          assertNear(played.second(`jumps/${name}`), expected, `${name} ${details}`);
        const start = played.frame("walker", null, 0.5).position;
        const end = played.frame("walker", null, 0.9, "left").position;
        const mid = played.frame("walker", null, 0.7).position;
        assertNear(mid.y, (start.y + end.y) / 2 + (9.81 * 0.4 * 0.4) / 8, details);
        checkTurn(played, count, legs.legs, "jumps/way/leaves");
      });

  test("jump covers turns, finite lasts, named/joints/free poses", (): void => {
    const feet = (legs: number) => walkerHips(legs).map((hip, leg) => ({ a: spot(hip.x, hip.z), b: onPart("walker", `foot${leg}`) }));
    const [first, ...others] = feet(TURNER.legs);
    assert.ok(first);
    const { played: spun, errors } = drawActs({
      seconds: 2, bodies: [ground, placeWalker({ id: "walker", ...TURNER, height: HEIGHT, speed: 0 })],
      statements: [
        AutoMovieMotionContact.bear({ id: "holds", from: STAGE_START, ends: [first, ...others], lasts: { type: "instant", id: "jumps/leave" }, balanced: [], pose: UNSTATED }),
        AutoMovieMotionPassage.jump({
          id: "jumps", from: STAGE_START, leaves: [], lands: feet(TURNER.legs), crouches: 0.3, pushes: 0.2, flies: 0.4, lasts: 0.5,
          low: {
            root: { frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: 0.42, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } },
            named: [{ frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: 0.42, z: 0 }, spread: { distance: 0.01, angle: 1 } }],
            joints: [{ body: "walker", ramp: 0.2, pace: { type: "keyed" }, keys: [{ before: 0, values: [{ of: "hip0", axis: "spread", value: 0 }] }] }],
            free: [],
          },
          air: {
            ...UNSTATED, share: 0.5,
            free: [{
              type: "goal", id: "airPose", when: { type: "moment", at: { type: "instant", id: "jumps/air" } },
              aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "walker", of: "knee0" } }, within: { least: 20, most: 40 }, tolerance: 2 },
            }],
          },
          turns: { frame: onPart("walker"), in: { type: "world" }, axis: { x: 0, y: 1, z: 0 }, count: 1, hold: { turnY: { type: "held", value: 0 } } },
        }),
      ],
    });
    const details = flightClock(spun);
    assert.deepEqual(errors, [], errors.length ? [details, landingTrace(spun), traceActFailure(spun)].join("\n") : details);
    assertNear(spun.second("jumps/land") - spun.second("jumps/leave"), 0.4, `the turn fits in the flight ${details}`);
    assertNear(spun.second("jumps/end") - spun.second("jumps/land"), 0.5, "the hold following the turn");
    assertNear(spun.second("jumps/end"), 1.4, "finite jump lasts");
    assertNear(spun.frame("walker", null, 0.3).position.y, 0.42, "low pose with named/joints", 0.01);
    checkTurn(spun, 1, TURNER.legs, "holds/way/bears");
    assert.equal(spun.second("holds/end"), spun.second("jumps/leave"));
    assertNear(spun.second("jumps/low"), 0.3, "crouch", 0.001);
    assertNear(spun.second("jumps/air"), 0.7, "air pose", 0.001);
    const knee = spun.value("walker", "knee0", spun.second("jumps/air"));
    assert.ok(knee >= 20 - 2 && knee <= 40 + 2, `airPose at the midpoint reached ${knee} degrees`);
    for (const id of ["rootLow", "named0Low", "airPose", "turns"]) {
      const goal = spun.report.statements.find(({ statement }) => statement.path.join("/") === "jumps/way/" + id);
      assert.ok(goal && goal.answers.length > 0 && goal.answers.every(({ outcome }) => outcome.type === "met"), JSON.stringify(goal));
    }
  });

  test("jump reports the unreachable split landing", (): void => {
    const feet = (legs: number) => walkerHips(legs).map((hip, leg) => ({ a: spot(hip.x, hip.z), b: onPart("walker", `foot${leg}`) }));
    const missed = drawActs({
      seconds: 1.5, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionPassage.jump({
        id: "split", from: STAGE_START, leaves: feet(4),
        lands: [{ a: spot(-3, 0), b: onPart("walker", "foot0") }, { a: spot(3, 0), b: onPart("walker", "foot1") }],
        crouches: 0.3, pushes: 0.2, flies: 0.3, lasts: 0.2, low: UNSTATED, air: { ...UNSTATED, share: 0.5 }, turns: null,
      })],
    });
    checkSplit(missed, ["split/way/lands0", "split/way/lands1"], "split/land");
  });

  function checkSplit(missed: ReturnType<typeof drawActs>, paths: [string, string], moment: string): void {
    assertMissed(missed, "m", ...paths);
    const { played, errors } = missed;
    const targets = [{ ...ORIGIN, x: -3 }, { ...ORIGIN, x: 3 }];
    // Two 0.6 m legs and 0.2 m between the hips cannot span 6 m, regardless of the pose.
    const second = played.second(moment);
    const left = played.frame("walker", "foot0", second).position;
    const right = played.frame("walker", "foot1", second).position;
    assert.ok(distanceOf(left, right) <= 1.4 + 1e-10);
    assert.ok(distanceOf(left, targets[0]!) + distanceOf(right, targets[1]!) >= 4.6 - 1e-10);
    for (const [leg, path] of paths.entries()) {
      const report = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
      assert.ok(report && report.answers.length > 0, path);
      if (Math.abs((leg === 0 ? left : right).x - targets[leg]!.x) > 0.001) assertMissed(missed, "m", path);
    }
    assertRelationGap(played, paths,
      (_, leg) => ({ position: targets[leg]!, rotation: STILL }),
      (time, leg, side) => played.frame("walker", "foot" + leg, time, side).position, errors);
  }

  test("course reports the unreachable pair of contacts", (): void => {
    const missed = drawActs({
      seconds: 1.5, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionPassage.course({
        id: "badCourse", from: STAGE_START, balanced: [],
        contacts: [{ a: spot(-3, 0), b: onPart("walker", "foot0"), from: "begin", to: null, sets: null }, { a: spot(3, 0), b: onPart("walker", "foot1"), from: "begin", to: null, sets: null }],
        beats: [{ name: "stand", arrives: 0.8, sets: "begin", turns: null, root: null, named: [], joints: [], free: [] }],
      })],
    });
    checkSplit(missed, ["badCourse/way/touch0", "badCourse/way/touch1"], "badCourse/begin");
  });

  test.each([12, -348])("turn covers authored approach and empty balanced at facing %d", (facing): void => {
    const hips: readonly IAutoMovieVector3[] = walkerHips(4);
    const { played, errors } = drawActs({
      seconds: 1, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionPassage.turn({
        id: "turns", from: STAGE_START, arrives: 1, balanced: [],
        approach: { pace: { type: "eased", peak: 0.35 } },
        pivots: hips.map((hip, leg) => ({ a: spot(hip.x, hip.z), b: onPart("walker", `foot${leg}`) })),
        faces: { frame: onPart("walker"), in: { type: "world" }, facing, spread: { distance: 0.01, angle: 0.5 } },
      })],
    });
    if (facing === -348) {
      // A held rotation vector beyond half a turn is ambiguous.
      assert.deepEqual(errors.map(({ kind }) => kind), ["range"]);
      assert.match(errors[0]!.reason, /348 degrees.*"faces" is left out/);
      assertNear(played.frame("walker", null, 1, "left").rotation.y, 0, "no turn", 0.001);
      return;
    }
    assert.deepEqual(errors, []);
    const { rotation } = played.frame("walker", null, 1, "left");
    const yaw = (2 * AutoMovieGeometryMath.atan2(rotation.y, rotation.w) * 180) / Math.PI;
    assertNear((yaw + 540) % 360 - 180, 12, "turned with approach and empty balanced", 0.5);
  });

  test("turn reports the conflict between facing and planted feet", (): void => {
    const hips: readonly IAutoMovieVector3[] = walkerHips(4);
    const missed = drawActs({
      seconds: 0.8, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionPassage.turn({
        id: "stuck", from: STAGE_START, arrives: 0.8, balanced: [],
        pivots: hips.map((hip, leg) => ({ a: spot(hip.x, hip.z), b: onPart("walker", `foot${leg}`) })),
        faces: { frame: onPart("walker"), in: { type: "world" }, facing: 170, spread: { distance: 0.01, angle: 0.5 } },
      })],
    });
    assertMissed(missed, "deg", "stuck/way/faces");
    const facing = missed.played.report.statements.find(({ statement }) => statement.path.join("/") === "stuck/way/faces");
    const error = facing?.answers.find(({ outcome }) => outcome.type === "nearest" || outcome.type === "impossible");
    assert.ok(error && (error.outcome.type === "nearest" || error.outcome.type === "impossible"));
    const { x, y, z, w } = missed.played.frame("walker", null, error.worst ?? 0.8, "left").rotation;
    const sine = AutoMovieGeometryMath.hypot(x, y, z);
    const yaw = sine === 0 ? 0 : 2 * AutoMovieGeometryMath.atan2(sine, Math.abs(w)) * y * Math.sign(w) * 180 / (Math.PI * sine);
    assertNear(error.outcome.remains.value, Math.abs(170 - yaw), "missed heading", 0.5);
    assertMissed(missed, "m", "stuck/way/pivot0", "stuck/way/pivot1", "stuck/way/pivot2", "stuck/way/pivot3");
    assertRelationGap(missed.played, hips.map((_, leg) => `stuck/way/pivot${leg}`),
      (_, leg) => ({ position: { ...hips[leg]!, y: 0 }, rotation: STILL }),
      (time, leg) => missed.played.frame("walker", `foot${leg}`, time).position);
  });

  // The box is driven, so nothing but the two statements decides its attitude.
  test.each<[string, IAutoMovieDirections, number]>([
    ["leaves open", { x: { type: "held", value: 0 } }, 12],
    ["holds", { turnY: { type: "held", value: 0 } }, 0],
  ])("a body turns about the normal of a pivot only where its hold %s that turn", (_, hold, yaw): void => {
    const turn = AutoMovieMotionPassage.turn({
      id: "turns", from: STAGE_START, arrives: 1, balanced: [], approach: { from: at("start", 0.4), pace: { type: "eased" } },
      pivots: [{ a: onPart("ground", "top"), b: onPart("box", "bottom"), hold }],
      faces: { frame: onPart("box"), in: { type: "world" }, facing: 12, spread: { distance: 0.01, angle: 0.5 } },
    });
    assert.deepEqual(findStatement(turn, "way/faces", "goal").approach, { from: at("start", 0.4), pace: { type: "eased" } });
    const box = placeBox({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { ...ORIGIN, y: 0.1 } });
    const drawn = drawActs({ seconds: 1, gravity: 0, bodies: [ground, { ...box, fixed: true }], statements: [turn] });
    const yawAt = (second: number): number => {
      const { y, w } = drawn.played.frame("box", null, second, second === 0 ? "right" : "left").rotation;
      return 2 * AutoMovieGeometryMath.atan2(y, w) * 180 / Math.PI;
    };
    for (const second of [0, 0.2, 0.4]) assertNear(yawAt(second), 0, `it waits at ${second}`, 0.5);
    assertNear(yawAt(1), yaw, "facing at the arrival", 0.51);
    const row = (path: string) => {
      const found = drawn.played.report.statements.find(({ statement }) => statement.path.join("/") === path);
      assert.ok(found && found.answers.length > 0, path);
      return found.answers;
    };
    // The relation is the stronger of the two, so it is the facing that is missed.
    for (const { outcome } of row("turns/way/pivot0")) assert.equal(outcome.type, "met");
    if (yaw === 12) {
      for (const { outcome } of row("turns/way/faces")) assert.equal(outcome.type, "met");
      return;
    }
    assertMissed(drawn, "deg", "turns/way/faces");
  });

  test("the ends of a beat reach their targets and set out as they state themselves, whatever the beat sets", (): void => {
    const near = reacherTip(0.5, { turn: 20, lift: 50, bend: -90 });
    const far = { ...near, x: near.x + 2 };
    const approach = { from: at("reaches/waits"), pace: { type: "eased" } } as const;
    const course = AutoMovieMotionPassage.course({
      id: "reaches", from: STAGE_START, balanced: [], contacts: [],
      beats: [
        { ...UNSTATED, name: "waits", arrives: 0.4, sets: null, turns: null },
        {
          ...UNSTATED, name: "there", arrives: 0.6, sets: "waits", turns: null,
          ends: [{ end: onPart("near", "tip"), target: worldAt(near) }, { end: onPart("far", "tip"), target: worldAt(far), approach }],
        },
      ],
    });
    for (const [order, stated] of [undefined, approach].entries()) {
      const goal = findStatement(course, `way/end${order}At1`, "goal");
      assert.deepEqual(goal.when, { type: "moment", at: at("@Passage/there") });
      assert.deepEqual(goal.approach, stated);
    }
    const played = playActs({
      seconds: 1.2, statements: [course],
      bodies: ["near", "far"].map((id, i) => placeReacher({ id, length: 0.5, at: { ...ORIGIN, x: 2 * i } })),
    });
    const tip = (id: string, second: number) => played.frame(id, "tip", second).position;
    assertNear(distanceOf(tip("far", 0.4), tip("far", 0)), 0, "it waits for its stated departure");
    assert.ok(distanceOf(tip("near", 0.4), tip("near", 0)) > 0.02, "nothing holds the other one back");
    for (const [id, target] of [["near", near], ["far", far]] as const)
      assertNear(distanceOf(tip(id, 1), target), 0, `${id} is there with its beat`);
  });

  test("the carrier hands over to its rest at one drawn moment", (): void => {
    const { steps } = walkerSteps({ legs: 4, height: HEIGHT, speed: SPEED, passes: 1 });
    const act = AutoMovieMotionPassage.steps({
      ...steps, id: "goes", from: STAGE_START, arrives: at("goes/end", drawnAbout(-0.25)),
      rests: { frame: onPart("walker"), in: { type: "world" }, place: { z: 1 }, spread: { distance: 0.003, angle: 0.5 } },
    });
    assert.deepEqual([...sharedDraws(act)], [[-0.25, "@Passage/arrives.offset"]]);
    const { during } = findStatement(act, "way/carries", "path");
    const { when } = findStatement(act, "way/rests", "goal");
    assert.ok(when.type === "interval");
    assert.deepEqual(when.from, during.to);
    assert.deepEqual(when.to, at("@Passage/end"));
  });

  test("ride covers balanced rider and seated pose", (): void => {
    const walker = placeWalker({ id: "rider", legs: 4, height: HEIGHT, speed: 0 });
    const riderOnCart: IAutoMovieStagingBody = {
      ...walker,
      start: { ...walker.start!, place: { ...walker.start!.place, position: { x: 0, y: 0.2 + HEIGHT, z: 0 } } },
    };
    const seats = walkerHips(4).map((hip, leg) => ({
      a: { type: "offset" as const, from: onPart("cart", "top"), by: { position: { x: hip.x, y: 0, z: hip.z }, rotation: STILL } },
      b: onPart("rider", `foot${leg}`),
    })) as [AutoMovieMotionPassage.IRide["seats"][0], ...AutoMovieMotionPassage.IRide["seats"][number][]];
    const cart: IAutoMovieStagingBody = placeBox({ id: "cart", half: { x: 0.5, y: 0.1, z: 0.5 }, mass: 40, at: { x: 0, y: 0.1, z: 0 } });
    const ridden = (carrier: IAutoMovieStagingBody): Parameters<typeof playActs>[0] => ({
      seconds: 2, bodies: [ground, carrier, riderOnCart],
      statements: [
        AutoMovieMotionContact.rest({
          id: "cartOnGround", from: STAGE_START, a: onPart("ground", "top"), b: onPart("cart", "bottom"),
          hold: { x: { type: "open" }, z: { type: "open" }, turnY: { type: "open" } }, lasts: null, stance: UNSTATED,
        }),
        AutoMovieMotionContact.bear({
          id: "before", from: STAGE_START, lasts: { type: "instant", id: "rides/contact" }, balanced: ["rider"], pose: UNSTATED, ends: seats,
        }),
        AutoMovieMotionPassage.ride({
          id: "rides", from: STAGE_START, arrives: 0.5, lasts: null, balanced: ["rider"], seats,
          carrier: {
            pace: { type: "eased" },
            course: { type: "points", frame: onPart("cart"), in: { type: "world" }, points: [{ place: { x: 0, y: 0.1, z: 0.8 } }], attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } } },
          },
          pose: { ...UNSTATED, root: { frame: onPart("rider"), in: onPart("cart", "top"), place: { x: 0, y: 0.45, z: 0 }, facing: 0, spread: { distance: 0.02, angle: 2 } } },
        }),
      ],
    });
    // The cart is driven, so its root goes as its way says and no weight of its own moves it.
    const played = playActs(ridden({ ...cart, fixed: true }), supportTrace);
    assertNear(played.frame("cart", null, 2).position.z, 0.8, "cart reached destination", 0.01);
    assertNear(played.frame("rider", null, 0.5).position.y, 0.2 + 0.45, "seated pose met", 0.025);
    // Without a drive, 40 kg and 20 kg that slide with a friction of 0.6 lack 353 N.
    const undriven = drawActs(ridden(cart)).played.report.limits.filter(({ limit, answer }) =>
      limit.body === "cart" && limit.field === "support" && answer.outcome.type !== "met");
    assert.ok(undriven.length > 0, "a way alone drives no cart");
  });

  test.each([
    ["an absent", undefined], ["a literal", 0], ["a derived", sum(0.25, -0.25)],
  ] as const)("a rider with %s time of mounting is in its shifted pose as the ride begins", (_, arrives): void => {
    const walker = placeWalker({ id: "rider", legs: 4, height: HEIGHT, speed: 0 });
    const hips = walkerHips(4);
    const seats = hips.map((hip, leg) => ({
      a: { type: "offset" as const, from: onPart("cart", "top"), by: { position: { x: hip.x, y: 0, z: hip.z }, rotation: STILL } },
      b: onPart("rider", `foot${leg}`),
    })) as [AutoMovieMotionPassage.IRide["seats"][0], ...AutoMovieMotionPassage.IRide["seats"][number][]];
    const played = playActs({
      seconds: 1.5, bodies: [
        placeBox({ id: "cart", half: { x: 0.5, y: 0.1, z: 0.5 }, mass: null, at: { x: 0, y: 0.1, z: 0 } }),
        { ...walker, start: { ...walker.start!, place: { ...walker.start!.place, position: { x: 0, y: 0.2 + HEIGHT, z: 0 } } } },
      ],
      statements: [
        AutoMovieMotionContact.bear({
          id: "before", from: STAGE_START, lasts: { type: "instant", id: "rides/contact" }, balanced: ["rider"], pose: UNSTATED, ends: seats,
        }),
        AutoMovieMotionPassage.ride({
          id: "rides", from: { ...STAGE_START, offset: 1 }, ...(arrives === undefined ? {} : { arrives }), lasts: null, balanced: ["rider"], seats, carrier: null,
          pose: {
            ...UNSTATED,
            root: { frame: onPart("rider"), in: onPart("cart", "top"), place: { x: 0, y: 0.45, z: 0, along: { direction: { ...ORIGIN, z: 1 }, distance: 0.04 } }, facing: 0, spread: { distance: 0.002, angle: 1 } },
          },
        }),
      ],
    }, supportTrace);
    assertNear(played.second("rides/contact"), 1, "contact", 1e-9);
    // Nothing else leads the trunk, so it is there at the contact and does not set out only then.
    assertNear(distanceOf(played.frame("rider", null, 1).position, { x: 0, y: 0.65, z: 0.04 }), 0, "seated pose", 0.004);
    for (const second of [0, 0.5, 1, 1.5])
      for (const [leg, hip] of hips.entries())
        assertNear(distanceOf(played.frame("rider", `foot${leg}`, second).position, { ...hip, y: 0.2 }), 0, `foot ${leg} at ${second}`);
  });

  test("ride reports the unreachable seat", (): void => {
    const missed = drawActs({
      seconds: 1.5,
      bodies: [
        placeBox({ id: "cart", half: { x: 0.3, y: 0.1, z: 0.3 }, mass: 30, at: { x: 0, y: 0.1, z: 3 } }),
        placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } }),
      ],
      statements: [AutoMovieMotionPassage.ride({
        id: "tooFar", from: STAGE_START, arrives: 0.6, lasts: null, balanced: [], pose: UNSTATED, carrier: null,
        seats: [{ a: onPart("cart", "top"), b: onPart("arm", "tip") }],
      })],
    });
    assertMissed(missed, "m", "tooFar/way/seat0");
    assertRelationGap(missed.played, ["tooFar/way/seat0"],
      (time, _, side) => missed.played.frame("cart", "top", time, side),
      (time, _, side) => missed.played.frame("arm", "tip", time, side).position);
  });
});

test("contacts beside the passes that count from one instant keep their own draws", () => {
  // Equal means on one instant tell whether the names come from the places and not from the values.
  const [early, late] = [drawnAbout(0.1), drawnAbout(0.1)];
  const [gone, left] = [drawnAbout(-0.2), drawnAbout(-0.2)];
  const act = AutoMovieMotionPassage.steps({
    id: "stands", from: STAGE_START, period: { least: 1, most: 1 }, count: 1, balanced: [], shift: null, carrier: null,
    ends: [{ id: "foot", phase: 0, limb: null, hangs: false, contacts: [] }],
    beside: [[early, gone], [late, left]].map(([from, to], i) => ({
      a: worldAt({ ...ORIGIN, x: i }), b: onPart("box", "bottom"), from: { ...STAGE_START, offset: from! }, to: at("stands/end", to!),
    })),
  });
  for (const [i, [from, to]] of [[early, gone], [late, left]].entries()) {
    const id = `@Passage/beside${i}`;
    assert.deepEqual(findStatement(act, `way/beside${i}`, "relation").during, {
      type: "interval",
      from: { ...STAGE_START, offset: { type: "shared", id: `${id}.from.offset`, number: from } },
      to: at("stands/end", { type: "shared", id: `${id}.to.offset`, number: to! }),
    });
  }
});

test.each([
  ["a literal", 0],
  ["a table", { type: "table", by: "skill", rows: [{ at: 0, value: 0 }, { at: 1, value: 0.4 }], otherwise: 0 }],
] as const)("a course is in its first stance as it begins where %s gives that beat no time", (_, arrives) => {
  const box = placeBox({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: ORIGIN });
  const root = (z: number) => ({ frame: onPart("box"), in: { type: "world" as const }, place: { ...ORIGIN, z }, facing: 0, spread: { distance: 0.001, angle: 0.5 } });
  const played = playActs({
    seconds: 1.5, gravity: 0, bodies: [{ ...box, fixed: true }],
    statements: [AutoMovieMotionPassage.course({
      id: "goes", from: { ...STAGE_START, offset: 0.5 }, balanced: [], contacts: [],
      beats: [
        { ...UNSTATED, name: "stands", arrives, sets: "begin", turns: null, root: root(0.2) },
        { ...UNSTATED, name: "arrives", arrives: 0.6, sets: "stands", turns: null, root: root(0.5) },
      ],
    })],
  });
  for (const [name, second, z] of [["stands", 0.5, 0.2], ["arrives", 1.1, 0.5]] as const) {
    assertNear(played.second(`goes/${name}`), second, name, 1e-9);
    assertNear(distanceOf(played.frame("box", null, second).position, { ...ORIGIN, z }), 0, `place of ${name}`);
  }
  assertNear(played.second("goes/end"), 1.1, "end", 1e-9);
});

test("steps shift the next touch in a turned table's axes", () => {
  const place = { x: 0, y: 0.6, z: 0.65 };
  const table = placeBox({ id: "table", half: { x: 0.2, y: 0.3, z: 0.4 }, mass: null, at: { ...place, y: 0.3 } });
  const played = playActs({
    seconds: 2, bodies: [
      { ...table, start: { ...table.start!, place: { ...table.start!.place, rotation: rotatedBy("y", 90) } } },
      placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
    ],
    statements: [AutoMovieMotionPassage.steps({
      id: "steps", from: STAGE_START, period: { least: 1, most: 1 }, count: 2, balanced: [], beside: [], carrier: null,
      shift: { in: onPart("table", "top"), by: { position: { ...ORIGIN, z: 0.08 }, rotation: STILL } },
      ends: [{
        id: "tip", phase: 0, limb: null, hangs: true,
        contacts: [{
          a: onPart("table", "top"), b: onPart("arm", "tip"), from: 0.5, to: 0.7,
          begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 },
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        }],
      }],
    })],
  });
  for (const pass of [0, 1]) for (const time of [0.5, 0.6, 0.7])
    assertNear(distanceOf(played.frame("arm", "tip", pass + time).position, { ...place, x: pass * 0.08 }), 0, "turned stride", 0.001);
});

test.each([null, "passes"])("a course frame whose next beat sets out at %s moves on or stops at the beat between", (sets) => {
  const box = placeBox({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: ORIGIN });
  const root = (z: number) => ({ frame: onPart("box"), in: { type: "world" as const }, place: { ...ORIGIN, z }, facing: 0, spread: { distance: 0.001, angle: 0.5 } });
  const played = playActs({
    seconds: 1.25, gravity: 0, bodies: [{ ...box, fixed: true }],
    statements: [AutoMovieMotionPassage.course({
      id: "goes", from: STAGE_START, balanced: [], contacts: [],
      beats: [
        { ...UNSTATED, name: "passes", arrives: 0.5, sets: "begin", turns: null, root: root(0.2) },
        { ...UNSTATED, name: "arrives", arrives: 0.5, sets, turns: null, root: root(0.4) },
      ],
    })],
  });
  const at = (second: number, side: "left" | "right") => {
    const state = played.reader.read({ second, side, rates: true }).bodies[0];
    assert.ok(state?.type === "present" && state.velocities);
    return { place: played.frame("box", null, second, side).position, velocities: state.velocities };
  };
  for (const [name, second, z] of [["passes", 0.5, 0.2], ["arrives", 1, 0.4]] as const) {
    assertNear(played.second(`goes/${name}`), second, name, 1e-9);
    const [left, right] = [at(second, "left"), at(second, "right")];
    for (const { place } of [left, right]) assertNear(distanceOf(place, { ...ORIGIN, z }), 0, `place of ${name}`);
    for (const [axis, rate] of left.velocities.entries()) assertNear(right.velocities[axis]!, rate, `rate ${axis} at ${name}`, axis < 3 ? 0.001 : 0.5);
  }
  const speed = at(0.5, "left").velocities[2]!;
  if (sets === null) {
    assert.ok(speed > 0.001, `it passes on at ${speed} m/s`);
    const before = at(0.499, "right").place.z;
    const after = at(0.501, "left").place.z;
    assert.ok(before < 0.2 && after > 0.2);
    assertNear((after - before) / 0.002, speed, "speed through the beat", 0.001);
  }
  else assertNear(speed, 0, "it stops", 0.001);
  assertNear(at(1, "right").velocities[2]!, 0, "it ends at rest", 0.001);
});

test.each([
  { hold: 0.4, release: 1.1, lifted: 1.7, quarter: null },
  { hold: 0.6, release: 1.3, lifted: 1.9, quarter: null },
  { hold: 0.4, release: 1.1, lifted: 1.7, quarter: 0.8 },
  { hold: 0.6, release: 1.3, lifted: 1.9, quarter: 0.85 },
])("a course keeps pose and rates where its contact begins and ends after $hold s (intervening beat $quarter)", ({ hold, release, lifted, quarter }) => {
  const table = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });
  const between = { type: "between", from: at("@Passage/meets"), to: at("@Passage/parts"), share: 0.25 } as const;
  const inside = quarter === null ? [] : [{ ...UNSTATED, name: "quarter", arrives: between, sets: null, turns: null }];
  const course = AutoMovieMotionPassage.course({
    id: "touches", from: STAGE_START, balanced: [],
    contacts: [{
      a: onPart("table", "top"), b: onPart("arm", "tip"), from: "meets", to: "parts", sets: "begin",
      hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
    }],
    beats: [
      { ...UNSTATED, name: "meets", arrives: 0.7, sets: null, turns: null },
      ...inside,
      { ...UNSTATED, name: "parts", arrives: hold, ...(quarter === null ? {} : { after: "meets" }), sets: null, turns: null },
      { ...UNSTATED, name: "lifts", arrives: 0.6, sets: "parts", turns: null, bends: [{ coordinate: { body: "arm", of: "lift" }, value: 70 }] },
    ],
  });
  if (quarter !== null)
    assert.deepEqual(findStatement(course, "quarter", "instant").bounds, [
      { after: at("@Passage/meets"), least: 0 }, { after: between, least: 0, most: 0 },
    ]);
  assert.deepEqual(findStatement(course, "parts", "instant").bounds, [
    ...(quarter === null ? [] : [{ after: at("@Passage/quarter"), least: 0 }]),
    { after: at("@Passage/meets"), least: 0, prefers: hold },
  ]);
  const touch = findStatement(course, "way/touch0", "relation");
  assert.deepEqual(touch.during, { type: "interval", from: at("@Passage/meets"), to: at("@Passage/parts") });
  assert.deepEqual(touch.begin, { over: 0, approach: { from: at("@Passage/begin") } });
  assert.deepEqual(touch.a, onPart("table", "top"));
  assert.deepEqual(touch.b, facing(onPart("arm", "tip")));
  assert.deepEqual(touch.hold, { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } });
  const bendPath = quarter === null ? "way/bend0At2" : "way/bend0At3";
  const bend = findStatement(course, bendPath, "goal");
  assert.deepEqual(bend.approach, { from: at("@Passage/parts"), omitAtArrival: true });
  assert.deepEqual(bend.when, { type: "moment", at: at("@Passage/lifts") });
  const played = playActs({
    seconds: 2, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
    statements: [course],
  });
  assertEventOrder(played, [
    "touches/begin", "touches/meets", ...(quarter === null ? [] : ["touches/quarter"]), "touches/parts", "touches/lifts",
  ]);
  const bearing = ["touches/way/touch0"];
  if (quarter !== null) {
    const second = played.second("touches/quarter");
    assertNear(second, quarter, "one quarter into contact", 1e-9);
    assertRelationChange(played, second, bearing, bearing);
    assertNear(distanceOf(played.frame("arm", "tip", second).position, { x: 0, y: 0.6, z: 0.65 }), 0, "quarter contact", 0.001);
  }
  for (const [name, expected, counts] of [["meets", 0.7, [0, 1]], ["parts", release, [1, 0]]] as const) {
    const second = played.second(`touches/${name}`);
    assertNear(second, expected, name, 1e-9);
    assertRelationChange(played, second, name === "meets" ? [] : bearing, name === "meets" ? bearing : []);
    const samples = (["left", "right"] as const).map((side) => played.reader.read({ second, side, rates: true }));
    assert.deepEqual(samples.map(({ relations }) => relations.length), counts, `contacts at ${name}`);
    const [left, right] = samples.map(({ bodies }) => bodies[1]);
    assert.ok(left?.type === "present" && left.rates && right?.type === "present" && right.rates);
    for (const side of ["left", "right"] as const)
      assertNear(distanceOf(played.frame("arm", "tip", second, side).position, { x: 0, y: 0.6, z: 0.65 }), 0, `touch at ${name}`);
    for (const [index, rate] of left.rates.entries()) {
      assertNear(right.values[index]!, left.values[index]!, `joint ${index} at ${name}`, 0.001);
      assertNear(right.rates[index]!, rate, `joint rate ${index} at ${name}`, 0.5);
    }
  }
  const middle = 0.7 + hold / 2;
  assertRelationChange(played, middle, bearing, bearing);
  assertNear(distanceOf(played.frame("arm", "tip", middle).position, { x: 0, y: 0.6, z: 0.65 }), 0, "held tip", 0.001);
  for (const name of ["lifts", "end"]) assertNear(played.second("touches/" + name), lifted, name, 1e-9);
  assertNear(played.value("arm", "lift", lifted), 70, "lifted", 0.5);
  for (const path of ["touches/way/touch0", "touches/" + bendPath]) {
    const row = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
    assert.ok(row && row.answers.length > 0 && row.answers.every(({ outcome }) => outcome.type === "met"), path);
    if (path === "touches/way/touch0") {
      assert.deepEqual(row.answers.map(({ part }) => part), ["meet", "x", "y", "z"]);
      for (const { interval, part } of row.answers) {
        assertNear(interval.start, 0.7, "contact starts", 1e-9);
        assertNear(interval.end, part === "meet" ? 0.7 : release, "contact ends", 1e-9);
      }
    } else {
      for (const { interval } of row.answers) {
        assertNear(interval.start, lifted, "lift starts", 1e-9);
        assertNear(interval.end, lifted, "lift ends", 1e-9);
      }
    }
  }
});

/** A matching endpoint attitude alone cannot distinguish signed whole turns. */
function assertTurn(played: ReturnType<typeof playActs>, path: string, second: number): void {
  const goal = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
  assert.ok(goal?.wish, path);
  assert.deepEqual(goal.answers.map(({ part }) => part).sort(), ["turnY", "turns"]);
  for (const { interval, outcome } of goal.answers) {
    assert.deepEqual(interval, { start: second, end: second });
    assert.equal(outcome.type, "met", JSON.stringify(goal));
  }
}

test.each([-1, 1])("a course counts %d whole turn of a freely spinning body at its beat", (count) => {
  const box = placeBox({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: ORIGIN });
  const course = AutoMovieMotionPassage.course({
    id: "turn", from: STAGE_START, balanced: [], contacts: [],
    beats: [{
      ...UNSTATED, name: "complete", arrives: 1, sets: null,
      turns: { from: "begin", frame: onPart("box"), in: { type: "world" }, axis: { ...ORIGIN, y: 1 }, count, hold: { turnY: { type: "held", value: 0 } } },
    }],
  });
  const turn = findStatement(course, "way/turns0", "goal");
  assert.deepEqual(turn.when, { type: "moment", at: at("@Passage/complete") });
  assert.deepEqual(turn.approach, { from: at("@Passage/begin") });
  assert.equal(turn.aim.type, "frame");
  assert.deepEqual(turn.aim.frame, onPart("box"));
  assert.deepEqual(turn.aim.in, { type: "world" });
  assert.deepEqual(turn.aim.turns, { axis: { x: 0, y: 1, z: 0 }, count });
  assert.deepEqual(turn.aim.hold?.turnY, { type: "held", value: 0 });
  const played = playActs({
    seconds: 1.25, gravity: 0, bodies: [{ ...box, start: { ...box.start!, velocity: { angular: { ...ORIGIN, y: count * 360 } } } }],
    statements: [course],
  });
  assertNear(played.second("turn/complete"), 1, "end beat", 1e-9);
  assertTurn(played, "turn/way/turns0", played.second("turn/complete"));
  for (const second of [0.25, 0.5, 0.75, 1]) for (const side of ["left", "right"] as const) {
    const q = played.frame("box", null, second, side).rotation;
    const angle = Math.PI * second * count;
    assertNear(Math.abs(q.y * Math.sin(angle) + q.w * Math.cos(angle)), 1, "quarter turns", 1 - Math.cos(Math.PI / 720));
    const body = played.reader.read({ second, side, rates: true }).bodies[0];
    assert.ok(body?.type === "present" && body.velocities);
    assertNear(body.velocities[4]!, count * 360, "spin", 0.5);
  }
});

test.each([1, -1])("one drawn heading counts its whole turn past half a circle and none before it, sense %d", (sense) => {
  // The free box keeps its spin. The beat reads the same draw, so it comes just when the box has turned that far.
  const speed: number = 190;
  const box = placeBox({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: ORIGIN });
  const wound = [1, 2, 3, 4, 5, 6].map((seed) => {
    const heading = sharedNumber("@Spin/heading", { type: "drawn", law: "even", mean: 180, deviation: 20, per: "occurrence", seed });
    const yaw = sum({ value: heading, factor: sense });
    const faced: IAutoMovieFrameOffset = { type: "offset", from: { type: "world" }, by: { position: ORIGIN, rotation: leaning({ yaw }) } };
    const played = playActs({
      seconds: 1.25, gravity: 0,
      bodies: [{ ...box, start: { ...box.start!, velocity: { angular: { ...ORIGIN, y: sense * speed } } } }],
      statements: [{
        type: "group", id: "spin", label: "Spin",
        statements: [AutoMovieMotionPassage.course({
          id: "turn", from: STAGE_START, balanced: [], contacts: [],
          beats: [{
            ...UNSTATED, name: "faces", arrives: sum({ value: heading, factor: 1 / speed }), sets: null,
            root: { frame: onPart("box"), in: faced, facing: 0, spread: { distance: 0.001, angle: 0.5 } },
            turns: {
              from: "begin", frame: onPart("box"), in: faced, axis: { ...ORIGIN, y: 1 },
              count: { type: "winding", from: 0, to: yaw }, hold: { turnY: { type: "held", value: 0 } },
            },
          }],
        })],
      }],
    });
    const second = played.second("spin/turn/faces");
    const degrees = speed * second;
    assert.ok(degrees >= 160 && degrees <= 200, String(degrees));
    const path = "spin/turn/way/turns0";
    const counted = played.report.statements.some(({ statement }) => statement.path.join("/") === path);
    assert.equal(counted, degrees > 180, String(degrees));
    if (counted) assertTurn(played, path, second);
    for (const time of [second / 2, second]) for (const side of ["left", "right"] as const) {
      const q = played.frame("box", null, time, side).rotation;
      const half = AutoMovieGeometryMath.radians(sense * speed * time) / 2;
      assertNear(Math.abs(q.y * Math.sin(half) + q.w * Math.cos(half)), 1, "heading on the way", 1 - Math.cos(Math.PI / 720));
      const body = played.reader.read({ second: time, side, rates: true }).bodies[0];
      assert.ok(body?.type === "present" && body.velocities);
      assertNear(body.velocities[4]!, sense * speed, "spin", 0.5);
    }
    return counted;
  });
  assert.deepEqual([...new Set(wound)].sort(), [false, true], "the draws fall on both sides of half a circle");
});
