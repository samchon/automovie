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
    assert.equal(result.success, told.every(({ kind }) => kind === "missing"));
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
    // Beside its way it is told how near it comes, and without a way back it takes no time.
    const beside = tell(mass, [place(1, -40)], drop(zero));
    assert.deepEqual(beside.kinds, ["missed"]);
    near(beside.value[1], 1, 0.002);
    assert.deepEqual(tell(mass, [place(0)], drop(vector(3, 1))).kinds, ["range"]);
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
