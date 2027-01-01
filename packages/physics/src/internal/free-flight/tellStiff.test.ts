import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightCase } from "./IFlightCase";
import { PICTURE } from "./PICTURE";
import { SHORTEST } from "./SHORTEST";
import { aimBounce } from "./aimBounce";
import { aimFlight } from "./aimFlight";
import { boundRetreat } from "./boundRetreat";
import { prepareFlightCase } from "./prepareFlightCase";
import { readPull } from "./readPull";
import { rollBall } from "./rollBall";
import { slowFlight } from "./slowFlight";
import { stepFreely } from "./stepFreely";

const RADIUS: number = 0.05;
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };
const fixed = (kind: "place" | "attitude", value: readonly number[]): IAutoMovieStagedCurve => ({
  kind, width: value.length as 3 | 4, times: Float64Array.of(0, 10),
  coefficients: Float64Array.from(value.flatMap((one) => [one, 0, 0, 0])),
});

test("sticking and rebounding shots each pay for one transverse correction", () => {
  // The smooth plate changes only Y. Over half a second a unit acceleration
  // adds 1/8 m along Z, so the unique correction is -1/4 m/s for either shot.
  for (const sticks of [true, false]) {
    for (const limit of [1, 0, 1]) {
      const source = prepare(0);
      let renewals = 0;
      let live = 0;
      const given: IFlightCase = {
        ...source, gravity: ZERO,
        solids: [{ ...source.solids[0]!, response: sticks ? "sticks"
          : { friction: 0, restitution: 1, stated: true, compliance: null } }],
        outside: { ...source.outside!, read: (_second, _state, out) => out.set([0, 0, 1, 0, 0, 0]) },
        work: {
          debit(resource) {
            if (resource === "renewals" && ++renewals > limit) throw new Error("shot renewal");
          },
          reserve(bytes) {
            live += bytes;
            return () => { live -= bytes; };
          },
        },
      };
      const begin = STATE.slice();
      begin[1] = RADIUS + 0.25;
      begin[7] = 0;
      const run = () => aimBounce(given, begin, 0, { statement: 1, solid: 0 },
        { statement: 2, at: fixed("place", [0, begin[1]!, 0]) }, 0.5, true);
      if (limit === 0) assert.throws(run, /shot renewal/);
      else {
        const shot = run();
        assert.ok(shot);
        assert.ok(Math.abs(shot.state[9]! + 0.25) < 1e-12);
        assert.ok(Math.abs(shot.state[8]! + (sticks ? 0.5 : 1)) < 1e-12);
        assert.deepEqual(given.report.findings.map(({ kind }) => kind), sticks ? ["conflict"] : []);
        if (!sticks) assert.deepEqual(shot.trial?.flight.touches.map(({ solid }) => solid), [0]);
      }
      assert.deepEqual([renewals, live], [1, 0]);
    }
  }
});

test("a no-op force reader leaves gravity alone at both predictor samples", () => {
  const source = prepare(0);
  const samples: number[] = [];
  const step = readPull({
    ...source, gravity: { x: 0, y: -8, z: 0 },
    outside: { ...source.outside!, read: (second, _state, out) => {
      samples.push(second);
      assert.deepEqual(Array.from(out), [0, 0, 0, 0, 0, 0]);
    } },
  }, STATE.slice(), 0, PICTURE);
  assert.deepEqual(samples, [0, AutoMovieGeometryMath.adjacentFloat64(PICTURE, false)]);
  assert.deepEqual(step.pull, [0, -8, 0]);
  assert.deepEqual(step.twist, [0, 0, 0]);
  assert.equal(step.stiffError, 0);
  assert.equal(step.length, PICTURE);
});

test.each([-4, 4])("a nonzero load projects only the moving retreat at %i N", (force) => {
  const source = prepare(0);
  const projections: number[] = [];
  const given: IFlightCase = {
    ...source, gravity: ZERO,
    outside: {
      ...source.outside!,
      read: (_second, _state, out) => { out[0] = force; },
      changes: { knots: [], read: (_from, _to, begin) => {
        projections.push(begin[7]!);
        return {
          force: { terms: [Math.abs(force), 0, 0], rest: 0 },
          moment: { terms: [0, 0, 0], rest: 0 },
        };
      } },
      varies: { knots: [], read: () => ({ force: 0, moment: 0, driving: { force: 0, moment: 0 } }) },
    },
  };
  // x(t) = 1 + t ± 2t². Only the negative load reaches the target at t=1.
  const way = {
    start: -1, end: 0, knots: [], step: Infinity,
    read: (t: number, out: Float64Array) => { out.set(STATE); out[0] = 1 + t; },
  };
  const apart = { place: 0, speed: 0, turn: 0, turning: 0 };
  const target = fixed("place", [0, RADIUS, 0]);
  assert.equal(boundRetreat(given, target, { way, to: 0, apart }, 1, 0.1, 0), force > 0);
  assert.deepEqual(projections, [1]);
});

test("halving a temporal ramp releases every predictor buffer on the last renewal", () => {
  const source = prepare(0);
  const state = STATE.slice();
  state[7] = 0;
  for (const limit of [4, 3, 4]) {
    let attempts = 0;
    let renewals = 0;
    let live = 0;
    const sizes: number[] = [];
    const run = () => readPull({
      ...source, gravity: ZERO,
      outside: { ...source.outside!, read: (second, _state, out) => out.set([6 * second, 0, 0, 0, 0, 0]) },
      work: {
        debit(resource) {
          if (resource === "attempts") ++attempts;
          if (resource === "renewals" && ++renewals > limit) throw new Error("predictor renewal");
        },
        reserve(bytes) {
          sizes.push(bytes);
          live += bytes;
          return () => { live -= bytes; };
        },
      },
    }, state, 0, PICTURE);
    if (limit === 3) assert.throws(run, /predictor renewal/);
    else {
      const pull = run();
      assert.equal(pull.length, PICTURE / 16);
      assert.equal(pull.stiffError, 0);
    }
    assert.deepEqual(sizes, [48, 120, 72, 104, 104]);
    assert.deepEqual([attempts, renewals, live], [5, 4, 0]);
  }
});

test("a rolling bracket narrower than one clock tick never accepts a stationary step", () => {
  const start = 2 ** 50;
  const given = prepare(0);
  const patches = new Map();
  for (const from of [0, start, 0]) {
    const step = rollBall(given, 0, STATE, from, from + 0.25, 1e-6, patches, { normal: [0, 1, 0], gap: 0 });
    if (from === start) assert.equal(step, null);
    else assert.equal(step?.way.end, PICTURE);
  }
});
test("a ramp from rest refines in time without inventing a spatial gradient", () => {
  const source = prepare(0);
  const state = STATE.slice();
  state[7] = 0;
  const outside: NonNullable<IFlightCase["outside"]> = {
    ...source.outside!, read: (second, _state, out) => out.set([6 * second, 0, 0, 0, 0, 0]),
  };
  const given = { ...source, outside, gravity: ZERO };
  const arc = stepFreely(given, state, 0, 1);
  assert.equal(arc.end, SHORTEST * PICTURE);
  const result = new Float64Array(13);
  arc.read(arc.end, result);
  assert.ok(Math.abs(result[7]! - 3 * arc.end ** 2) <= 1e-20);
  assert.deepEqual(given.report.findings, []);
});

test("a picture rounding up to one tick uses that tick on both sides of the stiffness cutoff", () => {
  const start = 2 ** 47;
  const tick = 1 / 32;
  assert.equal(start + PICTURE - start, tick);
  for (const rate of [64 - 2 ** -47, 64, 64 + 2 ** -46, 100, 64]) {
    const source = prepare(rate);
    const given = { ...source, gravity: ZERO };
    const step = readPull(given, STATE, start, PICTURE);
    assert.equal(step.length, tick);
    // Unit X speed predicts x=h. The spatial residual is rate*h³,
    // exceeding h/16 precisely above 64 at this clock.
    assert.equal(step.stiffError, rate > 64 ? rate * tick ** 3 : 0);
    assert.deepEqual(given.report.findings, []);
    for (let retry = 0; retry < 2; ++retry) {
      const way = stepFreely(given, STATE, start, start + 1);
      assert.equal(way.end, start + tick);
    }
    assert.deepEqual(given.report.findings.map(({ kind, value }) => [kind, value]),
      rate > 64 ? [["undecided", rate * tick ** 3]] : []);
  }
});

test("an unrepresentable picture advances one clock tick and reports the fallback once", () => {
  const start = 2 ** 50;
  const given = prepare(0);
  for (let i = 0; i < 2; ++i) {
    const arc = stepFreely(given, STATE, start, start + 1);
    assert.equal(arc.end, start + 0.25);
  }
  assert.deepEqual(given.report.findings.map(({ kind, severity }) => [kind, severity]), [["undecided", "error"]]);
});
/**
 * A ball of 1 kg on a smooth plate, under a force along Z that grows by `rate` newtons for each metre along X.
 *
 * At the speed `v` such a force changes by `rate v h` over a step `h`. That leaves `rate v h³`, and a 16th of the way
 * `v h` is admitted. So the least step of 1/960 s is too long from `960² / 16 = 57,600` N/m on.
 */
const prepare = (rate: number, radius: number = RADIUS): IFlightCase => {
  const inertia: number = 0.4 * radius * radius;
  const outside: NonNullable<IFlightCase["outside"]> = {
    jumps: [], pushes: [], limits: [], even: false, release: () => outside,
    read: (_second, state, out): void => out.set([0, 0, rate * state[0]!, 0, 0, 0]),
  };
  return {
    ...prepareFlightCase(createFindingReport("stiff"), {
      body: {
        body: 0, mass: 1,
        solids: [{ kind: "sphere", id: "ball", material: "rubber", radius, transform: { position: ZERO, rotation: STILL } }],
        shape: [{ second: 0, centre: ZERO, inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0), inner: ZERO }],
      },
      gravity: { x: 0, y: -9.81, z: 0 }, outside: null, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      solids: [{
        body: 1, link: 0, keeps: true, rolling: 0, resists: 1,
        solid: {
          kind: "box", id: "plate", material: "stone", halfExtents: { x: 1, y: 0.5, z: 1 },
          transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: STILL },
        },
        response: { friction: 0, restitution: 0, stated: true, compliance: null },
        place: fixed("place", [0, 0, 0]), attitude: fixed("attitude", [0, 0, 0, 1]),
      }],
    }, 0, 1),
    outside,
  };
};
const STATE: Float64Array = Float64Array.of(0, RADIUS, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0);

describe("repeated launches with changed correction history", () => {
  // In T seconds only nonnegative transverse speeds receive 2/T acceleration.
  // Each trajectory stays on its initial side of zero. With z(T) = 0 requested,
  // the misses divided by T are -1, +1, +1/2, -1 at speeds 0, -1, -1/2, 0.
  // The fourth launch has a mixed predecessor. Rejecting that extrapolation
  // restores speed zero with no predecessor, exactly the first input again.
  const time = 1 / 64;
  const height = 5 / 16;
  const place = fixed("place", [0, height, 0]);

  test.each(["direct", "sticks", "rebounds"] as const)("%s keeps the fourth launch and skips the repeated fifth", (path) => {
    for (const budget of [3, 2, 0, 3]) {
      const active = budget !== 0;
      const source = prepare(0, 1 / 16);
      const speeds: number[] = [];
      let attempts = 0, renewals = 0, operations = 0;
      let live = 0, peak = 0, reserved = 0;
      let midpoint = 0, walkReads = 0;
      const reader = source.gapReader;
      assert.ok(reader);
      const given: IFlightCase = {
        ...source, gapReader: {
          ...reader,
          readPair(...args) {
            if (attempts === 0) ++midpoint;
            else ++walkReads;
            return reader.readPair(...args);
          },
        }, gravity: ZERO, distance: 1 / 16384,
        solids: [{ ...source.solids[0]!, response: path === "sticks" ? "sticks"
          : { friction: 0, restitution: 1, stated: true, compliance: null } }],
        outside: {
          ...source.outside!,
          read(second, state, out) {
            const speed = state[9]!;
            if (second === 0) speeds.push(speed);
            out.set([0, 0, speed > 0 || (active && speed === 0) ? 2 / time : 0, 0, 0, 0]);
          },
        },
        work: {
          debit(resource, count = 1) {
            if (resource === "operations") operations += count;
            if (resource === "attempts") attempts += count;
            if (resource === "renewals") {
              renewals += count;
              if (renewals > budget) throw new Error("same launch");
            }
          },
          reserve(bytes) {
            reserved += bytes;
            live += bytes;
            peak = Math.max(peak, live);
            return () => { live -= bytes; };
          },
        },
      };
      const run = (): Float64Array => {
        if (path === "direct") {
          const shot = aimFlight(given, {
            place: { ...ZERO, y: height }, attitude: STILL, velocity: null, turning: null,
          }, [{ type: "place", statement: 2, second: time, at: place }], 0);
          assert.equal(shot.miss, active ? time / (2 * given.distance) : 0);
          return shot.state;
        }
        const begin = STATE.slice();
        begin[1] = height;
        begin[7] = 0;
        const shot = aimBounce(given, begin, 0, { statement: 1, solid: 0 },
          { statement: 2, at: place }, time, true);
        assert.ok(shot);
        assert.equal(shot.state[8], path === "sticks" ? -16 : -32);
        if (path === "rebounds") {
          assert.deepEqual(shot.trial?.flight.touches.map(({ solid, second }) => [solid, second]), [[0, time / 2]]);
        }
        return shot.state;
      };
      if (budget === 2) assert.throws(run, /same launch/);
      else {
        assert.equal(run()[9], active ? -0.5 : 0);
        assert.deepEqual(given.report.findings.map(({ kind }) => kind), [
          ...(path === "sticks" ? ["conflict"] : []),
          ...(active && path !== "direct" ? ["undecided"] : []),
        ]);
      }
      assert.deepEqual(speeds, !active ? [0] : budget === 2 ? [0, -1, -0.5] : [0, -1, -0.5, 0]);
      assert.equal(renewals, active ? 3 : 0);
      assert.equal(live, 0);
      // Each trial has one aim debit and one predictor. A rebound also walks
      // the plate and predicts again after impact. The refused aim never flies.
      const shots = speeds.length;
      const refused = Number(budget === 2);
      assert.equal(midpoint, path === "direct" ? 0 : 1);
      const predictors = operations - midpoint - walkReads;
      if (path === "rebounds") {
        assert.ok(walkReads >= shots);
        assert.equal(predictors, 2 * shots);
        assert.equal(attempts, 4 * shots + refused);
        assert.equal(reserved, (48 + 2 * 448) * shots);
        assert.equal(peak, 48 + 448);
      } else {
        assert.equal(walkReads, 0);
        assert.equal(predictors, shots);
        assert.equal(attempts, 2 * shots + refused);
        assert.equal(reserved, 448 * shots);
        assert.equal(peak, 448);
      }
      // Four distinct keys, then a match. In visit, direct keys hold 12
      // numbers plus 22 with history, sticking 3 plus 8, rebound 7 plus
      // 8 and one solid. Thus 114, 36 or 55 numbers remain in seen, with
      // at most three equal-length history comparisons and one bare match.
      // Skipping rounds 5–16 avoids 12 predictors (24 for a rebound) and
      // their scratch reservations. Key storage is outside that observer.
    }
  });
});

describe("tellStiff", (): void => {
  const steps: readonly (readonly [string, (given: IFlightCase) => number])[] = [
    ["in the air", (given) => stepFreely(given, STATE, 0, 1).end],
    ["on a surface", (given) => rollBall(given, 0, STATE, 0, 1, 1e-6, new Map(), { normal: [0, 1, 0], gap: 0 })!.way.end],
    ["through a solid", (given) => {
      const way = slowFlight(given, new Set([0]), STATE, 0, 1, 1e-6);
      assert.ok(typeof way !== "number");
      return way.end;
    }],
  ];
  test.each(steps)("a step %s that the least length leaves too long is told once", (_name, take): void => {
    const given = prepare(1_000_000);
    const known: number = given.report.findings.length;
    for (let count: number = 0; count < 2; ++count)
      assert.ok(Math.abs(take(given) - SHORTEST * PICTURE) <= 1e-9 * PICTURE);
    assert.deepEqual(given.report.findings.slice(known).map(({ kind, severity }) => `${kind} ${severity}`), ["undecided error"]);
  });

  test.each(steps)("a step %s that gets short enough tells nothing", (_name, take): void => {
    const given = prepare(1_000);
    const known: number = given.report.findings.length;
    const end: number = take(given);
    assert.ok(end < PICTURE && end > SHORTEST * PICTURE, `${end}`);
    assert.equal(given.report.findings.length, known);
  });

  test.each(steps)("a step %s must try the floor before reporting stiffness", (_name, take): void => {
    // 40,000 exceeds the 25,600 N/m limit at 1/640 s, but lies
    // below the 57,600 N/m limit at 1/960 s.
    const given = { ...prepare(40_000), fineness: 1.5 * SHORTEST };
    const known = given.report.findings.length;
    assert.equal(take(given), 1 / 960);
    assert.deepEqual(given.report.findings.slice(known), []);
  });
});
