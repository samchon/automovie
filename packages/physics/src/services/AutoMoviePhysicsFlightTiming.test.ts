import type { IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsFlight } from "./AutoMoviePhysicsFlight";
import { AutoMoviePhysicsFlightTiming } from "./AutoMoviePhysicsFlightTiming";
import { AutoMoviePhysicsInfluencePreparing } from "./AutoMoviePhysicsInfluencePreparing";

describe("The time of a flight", (): void => {
  const zero = { x: 0, y: 0, z: 0 }, still = { x: 0, y: 0, z: 0, w: 1 };
  const vector = (x: number = 0, y: number = 0, z: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const tolerance = { distance: 0.001, angle: 0.1, time: 0.001 };
  const at = (x: number, y: number, rate: number = 0): IAutoMovieStagedCurve => ({
    kind: "place", width: 3, times: Float64Array.of(0, 10), coefficients: Float64Array.of(x, rate, 0, 0, y, 0, 0, 0, 0, 0, 0, 0),
  });
  const props = (mass: number, wishes: readonly AutoMoviePhysicsFlight.IWish[], change: Partial<AutoMoviePhysicsFlightTiming.IProps> = {}): AutoMoviePhysicsFlightTiming.IProps => ({
    body: { body: 0, mass, solids: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(1, 1, 1, 0, 0, 0), inner: zero }] },
    gravity: { x: 0, y: -9.81, z: 0 }, tolerance,
    start: { place: zero, attitude: still, velocity: null, turning: null }, wishes, outside: null, begins: 0, ...change,
  });
  const time = (...given: Parameters<typeof props>): AutoMoviePhysicsFlightTiming.ITime => {
    const result = AutoMoviePhysicsFlightTiming.time(props(...given));
    assert.ok(result.success, result.success ? "" : result.errors[0].reason);
    return result.value;
  };
  /** The time that is given with something wrong, and all that is told of it. */
  const tell = (...given: Parameters<typeof props>): { readonly prefers: number; readonly kinds: readonly string[]; readonly value: readonly number[] } => {
    const result = AutoMoviePhysicsFlightTiming.time(props(...given));
    const told = [...(result.success ? [] : result.errors), ...(result.warnings ?? [])];
    assert.equal(result.success, told.every(({ severity }) => severity === "warning"));
    return { prefers: result.value.prefers, kinds: told.map(({ kind }) => kind), value: told[0].value as readonly number[] };
  };
  const near = (actual: number, expected: number, error: number): void => assert.ok(Math.abs(actual - expected) <= error, `${actual} is not ${expected}`);
  const place = (x: number, y: number = 0, rate: number = 0): AutoMoviePhysicsFlight.IWish => ({ type: "place", statement: 2, second: null, at: at(x, y, rate) });
  /** Speed with which it leaves for a place, by the fall alone. */
  const leave = (x: number, y: number, seconds: number): number => Math.hypot(x / seconds, y / seconds + 4.905 * seconds);

  test.each([8, 16])("checks %i mass keys without fitting inertia for a stated time or height", (count) => {
    const fixed = { type: "place" as const, statement: 1, second: 3, at: at(3, 0) };
    const base = props(2, [fixed]);
    const entry = base.body.shape[0]!;
    let reads = 0;
    const shape = Array.from({ length: count }, (_, second) => ({
      ...entry, second, get inertia() { ++reads; return entry.inertia; },
    }));
    const body = { ...base.body, shape };
    const original = AutoMoviePhysicsFlightTiming.time({ ...base, body });
    for (const second of [3, 5, 3]) {
      fixed.second = second;
      const result = AutoMoviePhysicsFlightTiming.time({ ...base, body });
      assert.deepEqual(result, AutoMoviePhysicsFlightTiming.time(props(2, [{ ...fixed }])));
      assert.equal(result.value.prefers, second);
      if (second === 3) assert.deepEqual(result, original);
    }
    const high = tell(2, [{ type: "height", statement: 2, above: 4.905 }], { body });
    assert.equal(high.prefers, 2);
    assert.deepEqual(high.kinds, ["missing"]);
    shape[1]!.second = 0;
    const invalid = AutoMoviePhysicsFlightTiming.time({
      ...base, body, tolerance: { ...tolerance, angle: 0 },
    });
    assert.ok(!invalid.success);
    assert.deepEqual(invalid.errors.map((error) => error.value), [
      [tolerance.distance, 0], shape.map(({ second }) => second),
    ]);
    shape[1]!.second = 1;
    assert.deepEqual(AutoMoviePhysicsFlightTiming.time({ ...base, body }), original);
    assert.equal(reads, 0);
  });

  test("a height fixes it for every weight", (): void => {
    for (const mass of [0.01, 900]) {
      const { least, most, prefers } = time(mass, [{ type: "height", statement: 1, above: 1.22625 }, place(3)]);
      for (const value of [least, most, prefers]) assert.ok(Math.abs(value - 1) < 1e-6);
    }
    // Onto something higher the fall is shorter, and off a table longer.
    for (const [height, rise] of [[2, 1.5], [0.5, -3]] as const)
      near(time(2, [{ type: "height", statement: 1, above: height }, place(3, rise)]).prefers, Math.sqrt((2 * height) / 9.81) + Math.sqrt((2 * (height - rise)) / 9.81), 1e-6);
  });

  test("a late target jump can replace an earlier miss even after the initial search", (): void => {
    const start = { place: zero, attitude: still, velocity: vector(1), turning: zero };
    for (const y of [0, 0.05, 0.2]) {
      const target = {
        ...at(1, 0.1), times: Float64Array.of(0, 5, 7),
        coefficients: Float64Array.of(...at(1, 0.1).coefficients, ...at(6, y).coefficients),
      };
      const wish = { type: "place" as const, statement: 1, at: target, second: null };
      if (y === 0) near(time(1, [wish], { start, gravity: zero }).prefers, 6, 1e-12);
      else {
        const result = tell(1, [wish], { start, gravity: zero });
        assert.deepEqual(result.kinds, ["missed"]);
        near(result.prefers, y < 0.1 ? 6 : 1, 1e-12);
        near(result.value[1]!, Math.min(y, 0.1), 1e-12);
      }
    }
  });

  test("a cubic target has its least launch speed in a later piece", (): void => {
    // On the second piece x = 2 + (t - 1)³, y = -t². Under g = -2 the
    // required speed is x/t. Its minimum solves 2u³ + 3u² = 2 for u = t - 1.
    const later = at(2, -1);
    later.coefficients[3] = 1;
    later.coefficients[5] = -2;
    later.coefficients[6] = -1;
    const target = {
      ...at(2, -1), times: Float64Array.of(3, 4, 6),
      coefficients: Float64Array.of(...at(2, -1).coefficients, ...later.coefficients),
    };
    const wish = { type: "place" as const, statement: 1, at: target, second: null };
    const result = time(1, [wish], { begins: 3, gravity: vector(0, -2) });
    const u = result.prefers - 1;
    assert.ok(u > 0 && u < 1);
    near(2 * u ** 3 + 3 * u ** 2, 2, 1e-12);
    const start = { place: zero, attitude: still, velocity: vector((2 + u ** 3) / result.prefers), turning: zero };
    near(time(1, [wish], { begins: 3, gravity: vector(0, -2), start }).prefers, result.prefers, tolerance.time);
  });

  test("the final jump and later repetitions both participate in timing", (): void => {
    const supplied = { place: zero, attitude: still, velocity: vector(1), turning: zero };
    const target = { ...at(1, 0.1), times: Float64Array.of(0, 5), terminal: Float64Array.of(6, 0, 0) };
    const wish = { type: "place" as const, statement: 1, at: target, second: null };
    near(time(1, [wish], { start: supplied, gravity: zero }).prefers, 6, 1e-12);
    const repeated = { ...at(1, 1), times: Float64Array.of(0, 2), repeats: { count: 3, rise: Float64Array.of(2, -1, 0) } };
    near(time(1, [{ ...wish, at: repeated }], { start: supplied, gravity: zero }).prefers, 3, 1e-12);
    const drops = { ...at(50, 0), times: Float64Array.of(0, 1), terminal: Float64Array.of(0, -1, 0) };
    const seconds = time(1, [{ ...wish, at: drops }], { gravity: vector(0, -2) }).prefers;
    assert.ok(seconds > 1 && seconds - 1 <= Number.EPSILON);
  });

  test("a delayed target under changing acceleration retains earlier competing minima", (): void => {
    // With pull t along x the ball is at 6t + t³/6. A miss at 0.1 s occurs
    // before the first horizon. A second target takes over after 0.4 s.
    const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
      jumps: [], pushes: [], limits: [], even: false, release: () => outside,
      read: (t, _state, out) => out.set([t, 0, 0, 0, 0, 0]),
      changes: { knots: [], read: (_from, to) => ({
        force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
      varies: { knots: [], read: () => ({ force: 0, moment: 0, driving: { force: 0, moment: 0 } }) },
    };
    const start = { place: zero, attitude: still, velocity: vector(6), turning: zero };
    for (const y of [0, 0.002, 0.01]) {
      const target = {
        ...at(0, 0), times: Float64Array.of(0, 0.4, 0.6),
        coefficients: Float64Array.of(...at(0.6 + 1 / 6000, 0.002).coefficients, ...at(3 + 1 / 48, y).coefficients),
      };
      const wish = { type: "place" as const, statement: 1, at: target, second: null };
      if (y === 0) near(time(1, [wish], { start, gravity: zero, outside }).prefers, 0.5, tolerance.time);
      else {
        const result = tell(1, [wish], { start, gravity: zero, outside });
        assert.deepEqual(result.kinds, y === 0.002 ? ["missed", "undecided"] : ["missed"]);
        near(result.value[1]!, 0.002, 1e-10);
        if (y > 0.002) near(result.prefers, 0.1, tolerance.time);
      }
    }
  });

  test.each([[0, 1], [-3, 1], [-3, 3]] as const)("a continuously increasing pull from %s reverses a receding launch without a jump with inertia %s", (initial, inertia) => {
    const slope = initial === 0 ? 12 : 6;
    const acceleration = (t: number) => initial + slope * t;
    const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
      jumps: [], pushes: [], limits: [], even: false, release: () => outside,
      read: (t, _state, out) => out.set([acceleration(t), 0, 0, 0, 0, 0]),
      changes: { knots: [], read: (from, to) => ({
        force: { terms: [Math.max(Math.abs(acceleration(from)), Math.abs(acceleration(to))), slope, 0], rest: 0 },
        moment: { terms: [0, 0, 0], rest: 0 },
      }) },
      varies: { knots: [], read: () => ({ force: 0, moment: 0, driving: { force: 0, moment: 0 } }) },
    };
    // With the negative initial acceleration the ball and the force
    // both point away from the target throughout the first trial.
    const start = { place: zero, attitude: still, velocity: vector(-1), turning: zero };
    const t = initial === 0 ? 0.8 : 2.01;
    const x = slope * t ** 3 / 6 + initial * t ** 2 / 2 - t;
    const base = props(1, [place(x)], { start, gravity: zero, outside });
    const body = { ...base.body, shape: [{ ...base.body.shape[0]!, inertia: Float64Array.of(1, inertia, inertia, 0, 0, 0) }] };
    const result = AutoMoviePhysicsFlightTiming.time({ ...base, body });
    assert.ok(result.success);
    near(result.value.prefers, t, tolerance.time);
    assert.deepEqual(result.warnings ?? [], []);
  });

  test.each(["push", "pull"])("a later %s reverses a flight that starts by moving away", (kind) => {
    const at = 0.3, push = kind === "push";
    const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
      jumps: [at], limits: [], even: false, release: () => outside,
      pushes: push ? [{ statement: 3, second: at, read: (_state, out) => out.set([20, 0, 0, 0, 0, 0]),
        varies: () => ({ force: 0, moment: 0 }) }] : [],
      read: (t, _state, out) => out.set([!push && t >= at ? 100 : 0, 0, 0, 0, 0, 0]),
      changes: { knots: [at], read: (from, to) => {
        assert.ok(from >= at || to < at);
        return { force: { terms: [!push && from >= at ? 100 : 0, 0, 0], rest: 0 },
          moment: { terms: [0, 0, 0], rest: 0 } };
      } },
      varies: { knots: [at], read: () => ({ force: 0, moment: 0, driving: { force: 0, moment: 0 } }) },
    };
    const start = { place: zero, attitude: still, velocity: vector(-10), turning: zero };
    // It is at -3 when the law changes. The remaining four metres take
    // 0.4 s at 10 m/s or the positive root of 50t² - 10t = 4.
    const result = time(1, [place(1)], { start, gravity: zero, outside });
    near(result.prefers, at + 0.4, 1e-12);
  });

  test("a continuous force can reverse beyond eight doublings at an announced bend", (): void => {
    const at = 5, t = 6, jerk = 360.3;
    // x(t) = -10 t + jerk (t - 5)³ / 6 after the bend. The force
    // itself stays continuous there, so the jump list is empty.
    const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
      jumps: [], limits: [], pushes: [], even: false, release: () => outside,
      read: (s, _state, out) => out.set([jerk * Math.max(0, s - at), 0, 0, 0, 0, 0]),
      changes: { knots: [at], read: (from, to) => ({
        force: { terms: [jerk * Math.max(0, to - at), from >= at ? jerk : 0, 0], rest: 0 },
        moment: { terms: [0, 0, 0], rest: 0 },
      }) },
      varies: { knots: [at], read: () => ({ force: 0, moment: 0, driving: { force: 0, moment: 0 } }) },
    };
    const start = { place: zero, attitude: still, velocity: vector(-10), turning: zero };
    const result = AutoMoviePhysicsFlightTiming.time(props(1, [place(0.05)], { start, gravity: zero, outside }));
    assert.ok(result.success, JSON.stringify(result));
    near(result.value.prefers, t, tolerance.time);
  });

  test("a short continuous ramp reverses the launch in a long even field", (): void => {
    const from = 0.003, to = 0.007, pull = 0.2;
    const rate = pull / (to - from);
    let reads = 0;
    const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
      jumps: [], limits: [], pushes: [], even: false, evenFrom: to, release: () => outside,
      read: (t, _state, out) => {
        ++reads;
        out.set([Math.min(pull, Math.max(0, rate * (t - from))), 0, 0, 0, 0, 0]);
      },
      changes: { knots: [from, to], read: (a) => ({
        force: { terms: [pull, a >= from && a < to ? rate : 0, 0], rest: 0 },
        moment: { terms: [0, 0, 0], rest: 0 },
      }) },
      varies: { knots: [from, to], read: () => ({ force: 0, moment: 0, driving: { force: 0, moment: 0 } }) },
    };
    // The ramp contributes its area to the velocity and acts at its
    // centroid, two thirds of the way from the lower end.
    const t = 100.02, duration = to - from;
    const x = -10 * t + pull * duration / 2 * (t - from - 2 * duration / 3) + pull / 2 * (t - to) * (t - to);
    const start = { place: zero, attitude: still, velocity: vector(-10), turning: zero };
    const result = AutoMoviePhysicsFlightTiming.time(props(1, [place(x)], { start, gravity: zero, outside }));
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(result.warnings ?? [], []);
    near(result.value.prefers, t, tolerance.time);
    // A picture-by-picture integration would need two reads per picture.
    assert.ok(reads < 60 * t, String(reads));
  });

  test("a late reversal leaves a long free tail beyond the trial interval", (): void => {
    let reads = 0;
    const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
      jumps: [6], limits: [], even: true, freeFrom: 0, release: () => outside,
      pushes: [{ statement: 3, second: 6, read: (_state, out) => out.set([10.125, 0, 0, 0, 0, 0]),
        varies: () => ({ force: 0, moment: 0 }) }],
      read: (_t, _state, out) => { ++reads; out.fill(0); },
      changes: { knots: [], read: () => ({
        force: { terms: [0, 0, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
      varies: { knots: [], read: () => ({ force: 0, moment: 0, driving: { force: 0, moment: 0 } }) },
    };
    const start = { place: zero, attitude: still, velocity: vector(-10), turning: zero };
    const result = AutoMoviePhysicsFlightTiming.time(props(1, [place(0.05)], { start, gravity: zero, outside }));
    assert.ok(result.success);
    near(result.value.prefers, 6 + 60.05 / 0.125, 1e-10);
    assert.deepEqual(result.warnings ?? [], []);
    assert.ok(reads < 486 * 60, String(reads));
  });

  test("a delayed end to lift still allows the return to the launch height", (): void => {
    const gravity = vector(0, -10), rise = 0.05;
    const prepared = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [{ mass: 1, centre: zero, solids: [], flow: null, moves: null }] },
      interval: { start: 0, end: 10 }, gravity, tolerance: tolerance.distance,
      laws: [{
        statement: 3, type: "field", on: [0], during: { start: 0, end: 3 }, size: null,
        in: { type: "moves", move: { place: at(0, 0), attitude: {
          kind: "attitude", width: 4, times: Float64Array.of(0, 10), coefficients: Float64Array.of(
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
          ),
        } } },
        even: vector(0, 10), central: 0,
      }],
    });
    assert.ok(prepared.success);
    assert.equal(prepared.value.freeFrom, 3);
    const start = { place: zero, attitude: still, velocity: vector(0, rise), turning: zero };
    const result = tell(1, [{ type: "height", statement: 1, above: 0.15 }], { start, gravity, outside: prepared.value });
    near(result.prefers, 3 + (rise + Math.sqrt(rise * rise + 20 * rise * 3)) / 10, 1e-10);
    assert.deepEqual(result.kinds, ["missing"]);
  });

  test("a changing law can end while an even field still delays the return", (): void => {
    const gravity = vector(0, -10), rise = 0.01;
    const axes: AutoMoviePhysicsInfluencePreparing.IFrameMoving = {
      type: "moves", move: { place: at(0, 0), attitude: {
        kind: "attitude", width: 4, times: Float64Array.of(0, 10),
        coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
      } },
    };
    const prepared = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [{ mass: 1, centre: zero, solids: [], flow: null, moves: null }] },
      interval: { start: 0, end: 10 }, gravity, tolerance: tolerance.distance,
      laws: [{
        statement: 3, type: "field", on: [0], during: { start: 0, end: 10 }, size: null,
        in: axes, even: vector(0, 9.99), central: 0,
      }, {
        statement: 4, type: "force", during: { start: 0, end: 0.1 }, size: null, in: axes,
        at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
        force: vector(0, 0.01), moment: null,
      }],
    });
    assert.ok(prepared.success);
    assert.equal(prepared.value.evenFrom, 0.1);
    assert.equal(prepared.value.freeFrom, undefined);
    const start = { place: zero, attitude: still, velocity: vector(0, rise), turning: zero };
    const result = tell(1, [{ type: "height", statement: 1, above: 0.006 }], { start, gravity, outside: prepared.value });
    near(result.prefers, 0.1 + 1 + Math.sqrt(1.2), 1e-10);
    assert.deepEqual(result.kinds, ["missing"]);
  });

  test("a final push puts the return beyond the entire trial under changing forces", (): void => {
    const at = 0.1, rise = 0.01;
    const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
      jumps: [at], limits: [], even: false, freeFrom: at, release: () => outside,
      pushes: [{ statement: 3, second: at, read: (_state, out) => out.set([0, 10, 0, 0, 0, 0]),
        varies: () => ({ force: 0, moment: 0 }) }],
      read: (t, _state, out) => out.set([0, t < at ? 10 : 0, 0, 0, 0, 0]),
      changes: { knots: [at], read: (from) => ({
        force: { terms: [from < at ? 10 : 0, 0, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
      varies: { knots: [at], read: () => ({ force: 0, moment: 0, driving: { force: 0, moment: 0 } }) },
    };
    const start = { place: zero, attitude: still, velocity: vector(0, rise), turning: zero };
    const result = tell(1, [{ type: "height", statement: 1, above: 5 }], { start, gravity: vector(0, -10), outside });
    const v = rise + 10;
    near(result.prefers, at + (v + Math.sqrt(v * v + 20 * rise * at)) / 10, 1e-10);
    assert.deepEqual(result.kinds, ["missing"]);
  });

  test("a direction reversing inside one picture bounds the arrival and the flight", (): void => {
    const end = 0.008;
    const prepared = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [{ mass: 1, centre: zero, solids: [], flow: null, moves: null }] },
      gravity: zero, interval: { start: 0, end: 1 }, tolerance: tolerance.distance,
      laws: [{
        statement: 3, type: "force", during: { start: 0, end: 1 }, size: null,
        at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
        in: { type: "told", read: (t, out) => {
          const s = t >= end / 4 && t < 3 * end / 4 ? -1 : 1;
          out.set([0, 0, 0, s, 0, 0, 0, 1, 0, 0, 0, s, 0, 0, 0, 0, 0, 0]);
        } },
        force: vector(0.2), moment: null,
      }],
    });
    assert.ok(prepared.success);
    const { enclosure, ...unknown } = prepared.value;
    assert.ok(enclosure);
    const start = { place: zero, attitude: still, velocity: vector(2), turning: zero };
    // Equal opposite pulses cancel both the impulse and its first
    // moment. The true first meeting is at exactly the chosen end.
    for (const [outside, kinds] of [[prepared.value, []], [unknown, ["undecided"]]] as const) {
      const given = props(1, [place(2 * end)], { outside, start, gravity: zero });
      const timed = AutoMoviePhysicsFlightTiming.time(given);
      assert.ok(timed.success);
      assert.deepEqual((timed.warnings ?? []).map(({ kind }) => kind), kinds);
      near(timed.value.prefers, end, tolerance.time);
      const flight = AutoMoviePhysicsFlight.fly({
        ...given, interval: { start: 0, end }, solids: [], wishes: [],
      });
      assert.ok(flight.success);
      assert.deepEqual((flight.warnings ?? []).map(({ kind }) => kind), kinds);
    }
  });

  test("a target accelerating with the field uses the relative acceleration until it stops", (): void => {
    const moving = at(4, 0);
    moving.coefficients[6] = -1;
    const wish = { type: "place" as const, statement: 1, at: moving, second: null };
    const seconds = time(1, [wish]).prefers;
    near(seconds, Math.sqrt(8 / 7.81), 1e-12);
    // At a later launch the target already has vertical velocity -4 m/s.
    const later = time(1, [wish], { begins: 2 }).prefers;
    const speed = (t: number): number => leave(4, -4 - 4 * t - t ** 2, t);
    for (const other of [later - tolerance.time, later + tolerance.time, 8]) assert.ok(speed(later) < speed(other));
  });

  test("the least speed accounts for target velocity and the time it stops", (): void => {
    for (const rate of [2, -1.5]) {
      const best = time(1, [place(5, 0, rate)]).prefers;
      const speed = (t: number): number => leave(5 + rate * Math.min(10, t), 0, t);
      for (const t of [best - tolerance.time, best + tolerance.time, 10])
        assert.ok(speed(best) < speed(t));
      near(9.81 ** 2 * best ** 4 / 4, 25 + 5 * rate * best, 1e-10);
    }
    const short = { ...at(5, 0, 2), times: Float64Array.of(0, 0.25) };
    near(time(1, [{ type: "place", statement: 1, at: short, second: null }]).prefers, Math.sqrt(11 / 9.81), 1e-12);
  });

  test("a place alone prefers the slowest begin", (): void => {
    // Over 4 metres on one level it leaves at 45 degrees with sqrt(4 * 9.81).
    const { least, most, prefers } = time(2, [place(4)]);
    assert.ok(Math.abs(prefers - Math.sqrt((2 * 4) / 9.81)) < 1e-6);
    assert.deepEqual([least, most], [0, Infinity]);
    for (const [x, y] of [[3, 2], [5, -4], [0, -2]] as const) {
      const { prefers: best } = time(2, [place(x, y)]);
      for (const other of [0.9, 0.99, 1.01, 1.1]) assert.ok(leave(x, y, best) < leave(x, y, other * best));
    }
  });

  test("a bound on the speed gives the range of the flat way", (): void => {
    for (const [x, y] of [[4, 0], [3, 2], [6, -1]] as const) {
      const slowest = leave(x, y, time(2, [place(x, y)]).prefers);
      const { least, most, prefers } = time(2, [{ type: "speed", statement: 1, least: 0, most: 1.3 * slowest }, place(x, y)]);
      near(leave(x, y, least), 1.3 * slowest, 1e-6);
      near(leave(x, y, most), 1.3 * slowest, 1e-6);
      near(leave(x, y, prefers), slowest, 1e-6);
      assert.ok(least < prefers && prefers < most);
      // Between two speeds above the slowest there are two ranges, and the flat one is given.
      const flat = time(2, [{ type: "speed", statement: 1, least: 1.1 * slowest, most: 1.3 * slowest }, place(x, y)]);
      near(flat.least, least, 1e-9);
      near(leave(x, y, flat.most), 1.1 * slowest, 1e-6);
      assert.ok(flat.most < prefers);
      assert.equal(flat.prefers, flat.most);
    }
  });

  test("a moving target gives the whole first range of launch speeds", (): void => {
    // The target (4 + t + t², -t²) falls with the field. Until it stops
    // the required speed is 4/t + 1 + t, with minimum 5 at t = 2.
    const target = at(4, 0, 1);
    target.coefficients[2] = 1;
    target.coefficients[6] = -1;
    const wish = { type: "place" as const, statement: 2, at: target, second: null };
    const field = { gravity: vector(0, -2) };
    const speed = (least: number, most: number) => ({ type: "speed" as const, statement: 1, least, most });
    const wide = time(1, [speed(0, 6), wish], field);
    near(wide.least, 1, 1e-12);
    near(wide.prefers, 2, 1e-12);
    near(wide.most, 4, 1e-12);
    const flat = time(1, [speed(5.5, 6), wish], field);
    near(flat.least, 1, 1e-12);
    near(flat.prefers, (9 - Math.sqrt(17)) / 4, 1e-12);
    assert.equal(flat.most, flat.prefers);
    const fixed = time(1, [speed(6, 6), wish], field);
    for (const t of [fixed.least, fixed.most, fixed.prefers]) near(t, 1, 1e-12);
    const conflict = tell(1, [speed(0, 4), wish], field);
    assert.deepEqual(conflict.kinds, ["conflict"]);
    near(conflict.prefers, 2, 1e-12);
    near(conflict.value[2]!, 5, 1e-12);
  });

  test("a minimum launch speed alone can split the times of a moving target", (): void => {
    const target = at(4, 0, 1);
    target.coefficients[2] = 1;
    target.coefficients[6] = -1;
    const wish = { type: "place" as const, statement: 2, at: target, second: null };
    const minimum = (least: number) => ({ type: "speed" as const, statement: 1, least, most: Infinity });
    const field = { gravity: vector(0, -2) };
    // The speed 4/t + 1 + t falls below 6 between 1 and 4 s.
    const flat = time(1, [minimum(6), wish], field);
    assert.equal(flat.least, 0);
    near(flat.most, 1, 1e-12);
    assert.equal(flat.prefers, flat.most);
    const all = time(1, [minimum(4), wish], field);
    assert.equal(all.least, 0);
    assert.equal(all.most, Infinity);
    near(all.prefers, 2, 1e-12);
    // In weightlessness 2/t + 1 reaches 2 at t = 2 and stays below it.
    const held = time(1, [minimum(2), place(2, 0, 1)], { gravity: zero });
    assert.equal(held.least, 0);
    near(held.most, 2, 1e-12);
    assert.equal(held.prefers, held.most);
  });

  test.each([0.5, -0.25])("a fixed centre and a spin of %s degrees per second give a circular pass", (rate) => {
    const base = props(1, []);
    const body = { ...base.body, shape: [{ ...base.body.shape[0]!, centre: vector(1) }] };
    const start = { ...base.start, velocity: vector(0, -rate * (Math.PI / 180)), turning: vector(0, 0, rate) };
    const given = { body, start, gravity: zero };
    const values = at(2, 0);
    let reads = 0;
    const target = { ...values, get coefficients() { ++reads; return values.coefficients; } };
    const wish = { type: "place" as const, statement: 2, second: null, at: target };
    const result = AutoMoviePhysicsFlightTiming.time(props(1, [wish], given));
    assert.ok(result.success);
    assert.deepEqual(result.warnings ?? [], []);
    near(result.value.prefers, 180 / Math.abs(rate), 1e-10);
    // One target position and the excursion of its single piece suffice.
    assert.ok(reads > 0 && reads <= 2, String(reads));
    near(time(1, [place(1, -Math.sign(rate))], given).prefers, 90 / Math.abs(rate), 1e-10);
    near(time(1, [place(0)], given).prefers, 360 / Math.abs(rate), 1e-10);
    const miss = tell(1, [place(3)], given);
    assert.deepEqual(miss.kinds, ["missed"]);
    near(miss.value[1]!, 1, 1e-12);
    near(miss.prefers, 180 / Math.abs(rate), 1e-10);
  });

  test("rotation of a translating centre can bring the root back after eight doublings", () => {
    const base = props(1, []);
    const body = { ...base.body, shape: [{ ...base.body.shape[0]!, centre: vector(1) }] };
    const t = 1998;
    // (1 - 0.001 s - cos(π s/t), -sin(π s/t)) reaches (0.002, 0) at the half turn.
    const start = { ...base.start, velocity: vector(-0.001, -Math.PI / t), turning: vector(0, 0, 180 / t) };
    near(time(1, [place(0.002)], { body, start, gravity: zero }).prefers, t, tolerance.time);
  });

  test("a fixed offset cancels for open and supplied launches at a moving target", () => {
    const target = at(4, 0, 1);
    target.coefficients[2] = 1;
    target.coefficients[6] = -1;
    const wish = { type: "place" as const, statement: 2, at: target, second: null };
    const { body, start } = props(1, [wish]);
    for (const centre of [zero, vector(2, -3, 1)]) {
      const shape = [{ ...body.shape[0]!, centre }];
      const field = { body: { ...body, shape }, gravity: vector(0, -2) };
      near(time(1, [wish], field).prefers, 2, 1e-12);
      const supplied = { ...start, velocity: vector(6), turning: zero };
      near(time(1, [wish], { ...field, start: supplied }).prefers, 1, 1e-12);
    }
  });

  test("a speed range skips a target jump and continues into the terminal hold", (): void => {
    const speed = { type: "speed" as const, statement: 1, least: 2, most: 4 };
    const target = { ...at(20, 0), times: Float64Array.of(0, 1, 3),
      coefficients: Float64Array.of(...at(20, 0).coefficients, ...at(0, 0, 1).coefficients),
      terminal: Float64Array.of(16, 0, 0) };
    const wish = { type: "place" as const, statement: 2, at: target, second: null };
    const held = time(1, [speed, wish], { gravity: zero });
    near(held.least, 4, 1e-12);
    near(held.most, 8, 1e-12);
    near(held.prefers, 8, 1e-12);
    const linear = time(1, [speed, place(2, 0, 1)], { gravity: zero, begins: 2 });
    near(linear.least, 4 / 3, 1e-12);
    near(linear.most, 4, 1e-12);
    near(linear.prefers, 4, 1e-12);
  });

  test("a direction leaves one time", (): void => {
    for (const degrees of [20, 45, 70]) {
      const angle = (degrees * Math.PI) / 180;
      const { least, most, prefers } = time(2, [{ type: "direction", statement: 1, direction: vector(Math.cos(angle), Math.sin(angle)) }, place(4)]);
      // On one level it falls by what it rises along the line.
      near(prefers, Math.sqrt((8 * Math.tan(angle)) / 9.81), 1e-6);
      assert.deepEqual([least, most], [prefers, prefers]);
    }
  });

  test("a place that moves is met where it is by then", (): void => {
    for (const rate of [2, -1.5])
      for (const begins of [0, 3]) {
        const speed: AutoMoviePhysicsFlight.IWish = { type: "speed", statement: 1, least: 12, most: 12 };
        const { least } = time(2, [speed, place(5, 0, rate)], { begins });
        // Where it stands by then is found up to a tenth of the error, which is a speed over the time.
        near(leave(5 + rate * (begins + least), 0, least), 12, tolerance.distance / least);
      }
    // It runs away faster than the body can follow, and is reached where it stands after 10 s.
    near(time(2, [{ type: "speed", statement: 1, least: 4, most: 4 }, place(5, 0, 9)], { gravity: zero }).prefers, 95 / 4, 1e-6);
  });

  test("a flight with each of its times has the stated speed", (): void => {
    const wishes: readonly AutoMoviePhysicsFlight.IWish[] = [{ type: "speed", statement: 1, least: 0, most: 9 }, place(4, 1)];
    const { least, most, prefers } = time(2, wishes);
    for (const [end, fits] of [[least, true], [prefers, true], [most, true], [0.98 * least, false], [1.02 * most, false]] as const) {
      const flight = AutoMoviePhysicsFlight.fly({
        body: props(2, []).body, gravity: vector(0, -9.81), tolerance, interval: { start: 0, end }, outside: null, solids: [],
        start: { place: zero, attitude: still, velocity: null, turning: zero },
        wishes: [{ type: "speed", statement: 1, least: 0, most: 9 }, { type: "place", statement: 2, second: end, at: at(4, 1) }],
      });
      assert.equal(flight.success, fits);
    }
  });

  test("through air it takes the time that its flight needs", (): void => {
    const [radius, mass] = [0.12, 0.6];
    const solids = [{ kind: "sphere", id: "ball", material: "leather", radius, transform: { position: zero, rotation: still } }] as const;
    const hold = (kind: "place" | "attitude", values: readonly number[]): IAutoMovieStagedCurve =>
      ({ kind, width: values.length as 3 | 4, times: Float64Array.of(0, 20), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) });
    const outside = AutoMoviePhysicsInfluencePreparing.prepare({
      gravity: vector(0, -9.81), interval: { start: 0, end: 20 }, tolerance: 0.001, body: { body: 0, links: [{ mass, centre: zero, solids, flow: null, moves: null }] },
      laws: [{
        type: "fluid", statement: 9, during: { start: 0, end: 20 }, size: null, on: [0], bounded: false, density: 1.2, viscosity: 0, flow: zero,
        surface: { type: "moves", move: { place: hold("place", [0, 0, 0]), attitude: hold("attitude", [0, 0, 0, 1]) } },
      }],
    });
    assert.ok(outside.success);
    const body: AutoMoviePhysicsFlight.IBody = { body: 0, mass, solids, shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.006, 0.006, 0.006, 0, 0, 0), inner: zero }] };
    const wishes: readonly AutoMoviePhysicsFlight.IWish[] = [{ type: "height", statement: 1, above: 2.5 }, place(6)];
    const { prefers } = time(mass, wishes, { body, outside: outside.value });
    const flight = AutoMoviePhysicsFlight.fly({
      body, gravity: vector(0, -9.81), tolerance, interval: { start: 0, end: prefers }, outside: outside.value, solids: [],
      start: { place: zero, attitude: still, velocity: null, turning: zero }, wishes: [wishes[0], { type: "place", statement: 2, second: prefers, at: at(6, 0) }],
    });
    // Both wishes hold in one flight only for this time.
    assert.ok(flight.success);
    // Drag shortens the way up and lengthens the way down, so little of the sum changes.
    near(prefers, 2 * Math.sqrt(5 / 9.81), 0.05);
  });

  test("a given speed through air arrives when its flight does", (): void => {
    const [radius, mass, drag, density] = [0.1, 0.05, 0.5, 1.2];
    const solids = [{ kind: "sphere", id: "ball", material: "foam", radius, transform: { position: zero, rotation: still } }] as const;
    const hold = (kind: "place" | "attitude", values: readonly number[]): IAutoMovieStagedCurve =>
      ({ kind, width: values.length as 3 | 4, times: Float64Array.of(0, 600), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) });
    const outside = AutoMoviePhysicsInfluencePreparing.prepare({
      gravity: vector(0, -9.81), interval: { start: 0, end: 600 }, tolerance: 0.001,
      body: { body: 0, links: [{ mass, centre: zero, solids, flow: { drag }, moves: null }] },
      laws: [{
        type: "fluid", statement: 9, during: { start: 0, end: 600 }, size: null, on: [0], bounded: false, density, viscosity: 0, flow: zero,
        surface: { type: "moves", move: { place: hold("place", [0, 0, 0]), attitude: hold("attitude", [0, 0, 0, 1]) } },
      }],
    });
    assert.ok(outside.success);
    const body: AutoMoviePhysicsFlight.IBody = { body: 0, mass, solids, shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.0002, 0.0002, 0.0002, 0, 0, 0), inner: zero }] };
    const drop = (velocity: IAutoMovieVector3) => ({ body, outside: outside.value, start: { place: zero, attitude: still, velocity, turning: zero } });
    // The air bears it by its weight: y = (w² m / p) ln cosh(p t / (m w)).
    const displaced = density * (4 / 3) * Math.PI * radius * radius * radius;
    const pull = (mass - displaced) * 9.81;
    const last = Math.sqrt(pull / (0.5 * density * drag * Math.PI * radius * radius));
    for (const deep of [2, 40]) {
      const expected = ((mass * last) / pull) * Math.acosh(Math.exp((deep * pull) / (last * last * mass)));
      const { least, most, prefers } = time(mass, [place(0, -deep)], drop(zero));
      assert.deepEqual([least, most], [prefers, prefers]);
      // What counts as met is a millimetre of the way at its speed there.
      near(prefers, expected, 0.002 / (last * Math.tanh((pull * expected) / (mass * last))));
    }
    // Beside its way it is told how near it comes, and without a way back it takes no time. Whether the drag of these long
    // falls is proved or only estimated is another question.
    const wrong = (kinds: readonly string[]): readonly string[] => kinds.filter((kind) => kind !== "undecided");
    const beside = tell(mass, [place(1, -40)], drop(zero));
    assert.deepEqual(wrong(beside.kinds), ["missed"]);
    near(beside.value[1], 1, 0.002);
    assert.deepEqual(wrong(tell(mass, [place(0)], drop(vector(3, 1))).kinds), ["range"]);
  });

  test("a time that only an estimate accepts warns, and one that is proved does not", (): void => {
    // A drag of 0.2 kg/s on 1 kg. Its change along a way and between two states follow from the speeds alone.
    const drag = 0.2;
    const known: AutoMoviePhysicsInfluencePreparing.IReader = {
      jumps: [], pushes: [], limits: [], even: false, release: () => known,
      read: (_second, state, out): void => out.set([-drag * state[7]!, -drag * state[8]!, -drag * state[9]!, 0, 0, 0]),
      changes: {
        knots: [],
        read: (_from, _to, _begin, _end, { place: [first, second, third] }) => ({
          force: { terms: [drag * first!, 2 * drag * second!, 3 * drag * third!], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
        }),
      },
      varies: { knots: [], read: (_from, _to, _state, _pace, { speed }) => ({ force: drag * speed, moment: 0, driving: { force: 0, moment: 0 } }) },
    };
    const { changes: _changes, varies: _varies, ...unknown } = known;
    const drop = { start: { place: zero, attitude: still, velocity: zero, turning: zero } };
    const fall = (seconds: number): number => (9.81 / drag) * (seconds - (1 - Math.exp(-drag * seconds)) / drag);
    const proved = AutoMoviePhysicsFlightTiming.time(props(1, [place(0, -fall(0.5))], { ...drop, outside: known }));
    assert.ok(proved.success);
    assert.deepEqual(proved.warnings ?? [], []);
    near(proved.value.prefers, 0.5, tolerance.time);
    // A moving target crosses the vertical path at the same instant. A narrow
    // time window cannot be certified from the same spatial accuracy.
    for (const target of [place(0, -fall(0.5)), place(-1, -fall(0.5), 2)]) {
      const held = AutoMoviePhysicsFlightTiming.time(props(1, [target], { ...drop, outside: known }));
      assert.ok(held.success);
      assert.deepEqual(held.warnings ?? [], []);
      near(held.value.prefers, 0.5, tolerance.time);
      const tight = tell(1, [target], { ...drop, outside: known, tolerance: { ...tolerance, time: 1e-9 } });
      assert.deepEqual(tight.kinds, ["undecided"]);
      assert.equal(tight.prefers, held.value.prefers);
    }
    // A local bound, as near a field centre, only applies to short intervals.
    const local: AutoMoviePhysicsInfluencePreparing.IReader = {
      ...known, varies: { knots: [], read: (from, to, ...rest) => to - from <= 0.01
        ? known.varies!.read(from, to, ...rest)
        : { force: Infinity, moment: Infinity, driving: { force: Infinity, moment: Infinity } } },
    };
    const split = AutoMoviePhysicsFlightTiming.time(props(1, [place(0, -fall(0.5))], { ...drop, outside: local }));
    assert.deepEqual(split, proved);
    const guessed = tell(1, [place(0, -fall(0.5))], { ...drop, outside: unknown });
    assert.deepEqual(guessed.kinds, ["undecided"]);
    assert.equal(guessed.prefers, proved.value.prefers);
    // A height alone is flown too. Up to the top at `log(1 + k v / g) / k` it rises by `(v - g t) / k`, and then falls that far.
    const root = (rises: (value: number) => boolean, most: number): number => {
      let [low, high]: [number, number] = [0, most];
      for (let round: number = 0; round < 60; ++round) {
        const middle: number = (low + high) / 2;
        if (rises(middle)) low = middle;
        else high = middle;
      }
      return low;
    };
    const top = (speed: number): number => Math.log(1 + (drag * speed) / 9.81) / drag;
    const above = 5;
    const speed = root((one) => (one - 9.81 * top(one)) / drag < above, 40);
    const back = top(speed) + root((seconds) => fall(seconds) < above, 4);
    const wish: AutoMoviePhysicsFlight.IWish = { type: "height", statement: 1, above };
    for (const [outside, kinds] of [[known, ["missing"]], [unknown, ["undecided", "missing"]]] as const) {
      const told = tell(1, [wish], { outside });
      assert.deepEqual(told.kinds, kinds);
      // Back at its begin it falls with 9 m/s, so a millimetre of the way is a ninth of a millisecond at both ends.
      near(told.prefers, back, 0.3 * tolerance.time);
    }
    // The weight alone would end it 2.3 ms earlier.
    assert.ok(back - 2 * Math.sqrt((2 * above) / 9.81) > 2 * tolerance.time);
    // A begin that is given is back when its own speed brings it back, whatever height is asked for.
    const leaves = (up: number) => ({ start: { place: zero, attitude: still, velocity: vector(1, up), turning: zero } });
    // The same bound of a place cannot determine a return to within one nanosecond.
    const tight = tell(1, [wish], { ...leaves(speed), outside: known, tolerance: { ...tolerance, time: 1e-9 } });
    assert.deepEqual(tight.kinds, ["undecided", "missing"]);
    assert.ok(Math.abs(tight.prefers - back) > 1e-9);
    near(tight.prefers, back, 0.3 * tolerance.time);
    for (const asked of [above, 1])
      near(tell(1, [{ ...wish, above: asked }], { ...leaves(speed), outside: known }).prefers, back, 0.3 * tolerance.time);
    near(tell(1, [wish], leaves(3)).prefers, 6 / 9.81, 1e-12);
    assert.equal(tell(1, [wish], leaves(-3)).prefers, 1);
    // An even force to the side changes no height, and one downwards counts beside the weight.
    const even: AutoMoviePhysicsInfluencePreparing.IReader = {
      jumps: [], pushes: [], limits: [], even: true, release: () => even, read: (_second, _state, out): void => out.set([5, -1, 0, 0, 0, 0]),
    };
    near(tell(1, [wish], { outside: even }).prefers, 2 * Math.sqrt((2 * above) / 10.81), 1e-12);
    const across = time(1, [wish, place(4)], { outside: even });
    for (const seconds of [across.least, across.prefers, across.most])
      near(seconds, 2 * Math.sqrt((2 * above) / 10.81), 1e-12);
    near(tell(1, [wish], { ...leaves(3), outside: even }).prefers, 6 / 10.81, 1e-12);
    // A weight alone and a stated second ask no force.
    assert.deepEqual(AutoMoviePhysicsFlightTiming.time(props(1, [place(4)])).warnings ?? [], []);
    assert.deepEqual(AutoMoviePhysicsFlightTiming.time(props(1, [{ type: "place", statement: 2, second: 1, at: at(4, 0) }], { outside: unknown })).warnings ?? [], []);
  });

  test("a receding miss excludes the rest of the search with one projection per trial", (): void => {
    let projected = 0, readings = 0;
    const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
      jumps: [], pushes: [], limits: [], even: false, release: () => outside,
      read: (t, _state, out) => {
        ++readings;
        out.set([t, 0, 0, 0, 0, 0]);
      },
      changes: { knots: [], read: (from, to) => {
        if (to - from > 100) ++projected;
        return { force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 } };
      } },
      varies: { knots: [], read: () => ({ force: 0, moment: 0, driving: { force: 0, moment: 0 } }) },
    };
    const start = { place: zero, attitude: still, velocity: vector(6), turning: zero };
    const result = AutoMoviePhysicsFlightTiming.time(props(1, [place(3 + 1 / 48, 0.002)], { start, outside, gravity: zero }));
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ kind }) => kind), ["missed"]);
    assert.deepEqual(result.warnings ?? [], []);
    assert.match(result.errors[0]!.reason, /A later approach remains open/);
    near(result.value.prefers, 0.5, tolerance.time);
    // One or two nominal trials and one check with the retained drift.
    assert.ok(projected >= 2 && projected <= 3, String(projected));
    // Stay below half the two readings per 60 Hz step of a full 256 s search.
    assert.ok(readings < 256 * 60, String(readings));
    for (const height of [0, -0.002, 0.002]) {
      projected = readings = 0;
      const next = AutoMoviePhysicsFlightTiming.time(props(1, [place(3 + 1 / 48, height)], { start, outside, gravity: zero }));
      assert.equal(next.success, height === 0);
      if (!next.success) assert.deepEqual(next.errors.map(({ kind }) => kind), ["missed"]);
      near(next.value.prefers, 0.5, tolerance.time);
      assert.ok(readings < 256 * 60, String(readings));
      if (height !== 0) assert.ok(projected >= 2 && projected <= 3, String(projected));
    }
  });

  test("a missed target needs separation on both sides of the nearest second", (): void => {
    // Under a horizontal acceleration t the centre is at 6t + t³/6.
    const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
      jumps: [], pushes: [], limits: [], even: false, release: () => outside,
      read: (t, _state, out) => out.set([t, 0, 0, 0, 0, 0]),
      changes: { knots: [], read: (_from, to) => ({
        force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
      varies: { knots: [], read: () => ({ force: 0, moment: 0, driving: { force: 0, moment: 0 } }) },
    };
    const start = { place: zero, attitude: still, velocity: vector(6), turning: zero };
    const wish = place(3 + 1 / 48, 0.002);
    const answer = tell(1, [wish], { start, outside, gravity: zero });
    near(answer.prefers, 0.5, tolerance.time);
    assert.deepEqual(answer.kinds, ["missed"]);
    const tight = tell(1, [wish], { start, outside, gravity: zero, tolerance: { ...tolerance, time: 1e-9 } });
    assert.deepEqual(tight.kinds, ["missed", "undecided"]);
  });

  test("what cannot be is told with what is missing, beside the nearest time", (): void => {
    const slow = tell(2, [{ type: "speed", statement: 1, least: 0, most: 5 }, place(4)]);
    assert.deepEqual(slow.kinds, ["conflict"]);
    near(slow.value[2], Math.sqrt(4 * 9.81), 1e-6);
    near(slow.prefers, Math.sqrt(8 / 9.81), 1e-6);
    // The place lies above the stated height, so the place alone counts.
    const low = tell(2, [{ type: "height", statement: 1, above: 1 }, place(3, 2)]);
    assert.deepEqual(low.kinds, ["conflict"]);
    near(low.prefers, time(2, [place(3, 2)]).prefers, 1e-9);
    // Without a weight a place alone has no slowest begin, and with a speed it is the way by the speed.
    const drifts = tell(2, [place(4)], { gravity: zero });
    assert.deepEqual([drifts.kinds, drifts.prefers, drifts.value[1]], [["missing"], 1, 1]);
    near(time(2, [{ type: "speed", statement: 1, least: 8, most: 8 }, place(4)], { gravity: zero }).prefers, 0.5, 1e-9);
    const open = tell(2, []);
    assert.deepEqual([open.kinds, open.prefers], [["missing"], 1]);
    assert.deepEqual(time(2, [{ type: "place", statement: 2, second: 1, at: at(4, 0) }]), { least: 1, most: 1, prefers: 1 });
  });

  test("rescales flight timing ranges consistently with length and time units", (): void => {
    const sL: number = 3.0;
    const sT: number = 1.5;
    const gScaled: number = 9.81 * (sL / (sT * sT));
    const base = time(2, [{ type: "speed", statement: 1, least: 0, most: 10 }, place(4, 1)]);
    const scaled = time(
      2,
      [
        { type: "speed", statement: 1, least: 0, most: 10 * (sL / sT) },
        {
          type: "place",
          statement: 2,
          second: null,
          at: {
            kind: "place",
            width: 3,
            times: Float64Array.of(0, 10 * sT),
            coefficients: Float64Array.of(4 * sL, 0, 0, 0, 1 * sL, 0, 0, 0, 0, 0, 0, 0),
          },
        },
      ],
      {
        gravity: { x: 0, y: -gScaled, z: 0 },
        tolerance: { distance: tolerance.distance * sL, angle: tolerance.angle, time: tolerance.time * sT },
      },
    );
    near(scaled.least, base.least * sT, 1e-6 * sT);
    near(scaled.most, base.most * sT, 1e-6 * sT);
    near(scaled.prefers, base.prefers * sT, 1e-6 * sT);
  });
});
