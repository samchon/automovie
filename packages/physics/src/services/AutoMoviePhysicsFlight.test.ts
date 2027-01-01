import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigFlow, IAutoMovieRigSolid, IAutoMovieStagedCurve, IAutoMovieVector3, IAutoMovieWorkObserver } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fallFreely } from "../internal/free-flight/fallFreely";
import { AutoMoviePhysicsFlight } from "./AutoMoviePhysicsFlight";
import { AutoMoviePhysicsInfluencePreparing } from "./AutoMoviePhysicsInfluencePreparing";

describe("A free body", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 }, zero = { x: 0, y: 0, z: 0 };
  const vector = (x: number = 0, y: number = 0, z: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const interval = { start: 0, end: 2 };
  const tolerance = { distance: 0.001, angle: 0.1, time: 0.001 };
  const line = (kind: "place" | "attitude", from: readonly number[], rate: readonly number[]): IAutoMovieStagedCurve => ({
    kind, width: from.length as 3 | 4, times: Float64Array.of(0, 20), coefficients: Float64Array.from(from.flatMap((value, index) => [value, rate[index] ?? 0, 0, 0])),
  });
  const slab: AutoMoviePhysicsFlight.IBody = {
    body: 0, mass: 5, solids: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.1, 0.4, 0.5, 0, 0, 0), inner: zero }],
  };
  const ask = (props: Partial<AutoMoviePhysicsFlight.IProps>): ReturnType<typeof AutoMoviePhysicsFlight.fly> => AutoMoviePhysicsFlight.fly({
    body: slab, gravity: { x: 0, y: -9.81, z: 0 }, tolerance, interval,
    start: { place: { x: 0, y: 1, z: 0 }, attitude: still, velocity: null, turning: zero }, wishes: [], outside: null, solids: [], ...props,
  });
  const fly = (props: Partial<AutoMoviePhysicsFlight.IProps>): AutoMoviePhysicsFlight.IFlight => {
    const flight = ask(props);
    assert.ok(flight.success, flight.success ? "" : flight.errors[0].reason);
    return flight.value;
  };
  /** The flight that is given with something wrong, and all that is told of it. */
  const tell = (props: Partial<AutoMoviePhysicsFlight.IProps>): { readonly flight: AutoMoviePhysicsFlight.IFlight; readonly kinds: readonly string[]; readonly value: readonly number[] } => {
    const flight = ask(props);
    const told = [...(flight.success ? [] : flight.errors), ...(flight.warnings ?? [])];
    // What is assumed or only estimated warns, and everything else says that the flight is another one.
    assert.equal(flight.success, told.every(({ severity }) => severity === "warning"));
    return { flight: flight.value, kinds: told.map(({ kind }) => kind), value: told[0].value as readonly number[] };
  };
  const near = (actual: number, expected: number, error: number): void => assert.ok(Math.abs(actual - expected) <= error, `${actual} is not ${expected}`);
  /** Numbers that look drawn and are the same in every run. */
  const draw = (seed: number): (() => number) => {
    let state: number = seed;
    return (): number => {
      state = (state * 16_807) % 2_147_483_647;
      return state / 2_147_483_647;
    };
  };

  /** Place, attitude and both speeds of the root at a second. */
  const read = ({ pieces: { place, attitude } }: AutoMoviePhysicsFlight.IFlight, second: number, side: "left" | "right" = "left"): { readonly place: IAutoMovieVector3; readonly attitude: IAutoMovieQuaternion; readonly speed: IAutoMovieVector3; readonly turning: IAutoMovieVector3 } => {
    const [value, rate] = [new Float64Array(7), new Float64Array(7)];
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(place!, second, side, value, rate, 0);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude!, second, side, value, rate, 3);
    const [x, y, z, a, b, c, d] = value;
    const own = AutoMovieGeometryQuaternion.normalize({ x: a, y: b, z: c, w: d });
    // Twice the rate of the quaternion times its inverse.
    const turn = AutoMovieGeometryQuaternion.multiply({ x: rate[3], y: rate[4], z: rate[5], w: rate[6] }, { x: -own.x, y: -own.y, z: -own.z, w: own.w });
    return { place: vector(x, y, z), attitude: own, speed: vector(rate[0], rate[1], rate[2]), turning: vector(2 * turn.x, 2 * turn.y, 2 * turn.z) };
  };
  const apart = (a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number => 2 * AutoMovieGeometryMath.acos(Math.min(1, Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w)));

  const ball = (radius: number, mass: number, share: number): AutoMoviePhysicsFlight.IBody => ({
    body: 0, mass, solids: [{ kind: "sphere", id: "ball", material: "rubber", radius, transform: { position: zero, rotation: still } }],
    shape: [{ second: 0, centre: zero, inertia: Float64Array.of(share, share, share, 0, 0, 0).map((one) => one * mass * radius * radius), inner: zero }],
  });
  const block = (halfExtents: IAutoMovieVector3, position: IAutoMovieVector3): IAutoMovieRigSolid =>
    ({ kind: "box", id: "plate", material: "stone", halfExtents, transform: { position, rotation: still } });
  const floor = (change: Partial<AutoMoviePhysicsFlight.ISolid> = {}, friction: number = 0, restitution: number = 0.5): AutoMoviePhysicsFlight.ISolid => ({
    body: 1, link: 0, keeps: true, rolling: 0, resists: null, response: { friction, restitution, stated: true, compliance: null },
    solid: block(vector(60, 0.5, 60), vector(0, -0.5, 0)), place: line("place", [0, 0, 0], []), attitude: line("attitude", [0, 0, 0, 1], []), ...change,
  });
  const open = (place: IAutoMovieVector3 = vector(0, 1)): AutoMoviePhysicsFlight.IState => ({ place, attitude: still, velocity: null, turning: zero });
  const closed = (place: IAutoMovieVector3, velocity: IAutoMovieVector3, turning: IAutoMovieVector3 = zero): AutoMoviePhysicsFlight.IState => ({ place, attitude: still, velocity, turning });

  describe("flight work", () => {
    const request: AutoMoviePhysicsFlight.IProps = {
      body: ball(0.1, 1, 0.4), gravity: zero, start: closed(vector(0, 1), vector(1)),
      interval: { start: 0, end: 1 / 60 }, wishes: [], outside: null, solids: [], tolerance,
    };
    const reader = (read: AutoMoviePhysicsInfluencePreparing.IReader["read"]): AutoMoviePhysicsInfluencePreparing.IReader => {
      const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
        even: false, jumps: [], pushes: [], limits: [], release: () => outside, read,
        changes: { knots: [], read: () => ({
          force: { terms: [0, 0, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
        }) },
        varies: { knots: [], read: () => ({ force: 0, moment: 0, driving: { force: 0, moment: 0 } }) },
      };
      return outside;
    };
    const observe = (reject?: number) => {
      const counts = { operations: 0, attempts: 0, renewals: 0 };
      const scratch = { live: 0, peak: 0, reserved: 0 };
      const stack: number[] = [];
      const work: IAutoMovieWorkObserver = {
        debit(resource, count = 1) {
          if (resource !== "operations" && resource !== "attempts" && resource !== "renewals")
            assert.fail(resource);
          counts[resource] += count;
        },
        reserve(bytes) {
          if (bytes === reject) throw new Error("scratch limit");
          const index = ++scratch.reserved;
          stack.push(index);
          scratch.live += bytes;
          scratch.peak = Math.max(scratch.live, scratch.peak);
          return () => {
            assert.equal(stack.pop(), index);
            scratch.live -= bytes;
          };
        },
      };
      return { work, counts, scratch };
    };

    function replay(props: AutoMoviePhysicsFlight.IProps): void {
      const baseline = observe();
      const expected = AutoMoviePhysicsFlight.fly(props, baseline.work);
      const n = baseline.counts.renewals;
      assert.ok(n > 0);
      assert.equal(baseline.scratch.live, 0);
      const refused = new Error("renewal refused");
      for (const limit of [n - 1, n]) {
        const { counts, scratch, work } = observe();
        const run = () => AutoMoviePhysicsFlight.fly(props, {
          ...work,
          debit(resource, count) {
            work.debit(resource, count);
            if (counts.renewals > limit) throw refused;
          },
        });
        if (limit < n) assert.throws(run, (error) => error === refused);
        else {
          assert.deepEqual(run(), expected);
          assert.deepEqual(counts, baseline.counts);
        }
        assert.equal(counts.renewals, n);
        assert.equal(scratch.live, 0);
      }
    }

    test("the aimed flight and both sticking and rebounding shots release refused retries", () => {
      const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
        even: false, jumps: [], pushes: [], limits: [], release: () => outside,
        read: (_t, state, out) => out.set([-0.2 * state[7]!, -0.2 * state[8]!, 0, 0, 0, 0]),
      };
      const goal: AutoMoviePhysicsFlight.IWish = {
        type: "place", statement: 1, second: 0.8, at: line("place", [2, 1.1, 0], []),
      };
      for (const solid of [null, floor(), floor({ response: "sticks" })])
        replay({
          ...request, outside, start: open(vector(0, 1.1)), gravity: vector(0, -9.81),
          interval: { start: 0, end: 0.8 }, solids: solid ? [solid] : [],
          wishes: solid ? [{ type: "touch", statement: 2, solid: 0 }, goal] : [goal],
        });
    });

    test("a ramp from rest coasts with the integrated world momentum and energy", () => {
      const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
        even: false, jumps: [1], pushes: [], limits: [], freeFrom: 1, release: () => outside,
        read: (t, _state, out) => out.set([0, 0, t < 1 ? -6 * t : 0, 0, 0, 0]),
      };
      const result = AutoMoviePhysicsFlight.fly({
        ...request, start: closed(zero, zero), outside, interval: { start: 0, end: 2 },
      });
      assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
      for (const t of [0.25, 0.5, 1, 1.25, 2]) {
        const sample = read(result.value, t);
        const speed = 3 * Math.min(1, t) ** 2;
        near(sample.place.z, t <= 1 ? -(t ** 3) : -1 - 3 * (t - 1), tolerance.distance);
        near(sample.speed.z, -speed, 0.001);
        near(sample.place.x, 0, tolerance.distance);
        near(sample.place.y, 0, tolerance.distance);
        near(sample.speed.z ** 2 / 2, speed ** 2 / 2, 0.003);
      }
    });

    test("counts one free step for weight alone, independent of duration", () => {
      for (const end of [1 / 60, 10]) {
        const props = { ...request, gravity: vector(0, -9.81), interval: { start: 0, end } };
        const { work, counts, scratch } = observe();
        assert.deepEqual(AutoMoviePhysicsFlight.fly(props, work), AutoMoviePhysicsFlight.fly(props));
        assert.deepEqual(counts, { operations: 1, attempts: 2, renewals: 0 });
        assert.deepEqual(scratch, { live: 0, peak: 0, reserved: 0 });
      }
    });

    test("counts analytic free movement at two length scales", () => {
      for (const scale of [1, 1e-3]) {
        const props = {
          ...request,
          gravity: vector(0, -10 * scale),
          start: closed(vector(0, 1 * scale), vector(2 * scale)),
          interval: { start: 0, end: 2 },
        };
        const { work, counts, scratch } = observe();
        const flown = AutoMoviePhysicsFlight.fly(props, work);
        assert.deepEqual(flown, AutoMoviePhysicsFlight.fly(props));
        assert.deepEqual(counts, { operations: 1, attempts: 2, renewals: 0 });
        assert.deepEqual(scratch, { live: 0, peak: 0, reserved: 0 });
        const end = read(flown.value!, 2);
        near(end.place.x, 4 * scale, 1e-9 * scale);
        near(end.place.y, (1 - 20) * scale, 1e-8 * scale);
        near(end.speed.x, 2 * scale, 1e-12);
        near(end.speed.y, -20 * scale, 1e-12);
      }
    });

    test("an eccentric root without spin needs one aim for a moving target", () => {
      const at = line("place", [4, 0, 0], [1, 0, 0]);
      at.coefficients[2] = 1;
      at.coefficients[6] = -1;
      const wishes = [{ type: "place" as const, statement: 1, second: null, at }];
      for (const centre of [zero, vector(2, -3, 1)]) {
        const body = { ...slab, shape: [{ ...slab.shape[0]!, centre }] };
        const { work, counts, scratch } = observe();
        const result = AutoMoviePhysicsFlight.fly({
          ...request, body, gravity: vector(0, -2), start: open(zero), interval, wishes,
        }, work);
        assert.deepEqual(counts, { operations: 1, attempts: 2, renewals: 0 });
        assert.equal(scratch.reserved, 0);
        assert.ok(result.success, JSON.stringify(result));
        near(result.value.start.linear.x, 5, 1e-12);
        near(read(result.value, 2).place.x, 10, 1e-12);
      }
    });

    test("the finished flight checks a short target piece on a later repeat", () => {
      const far = line("place", [4, 0, 0], []);
      const coefficients = Float64Array.of(...far.coefficients, ...line("place", [2, 0, 0], []).coefficients, ...far.coefficients);
      let reads = 0;
      const at = {
        ...far, times: Float64Array.of(0, 0.111, 0.112, 1),
        repeats: { count: 2, rise: Float64Array.of(-2, 0, 0) },
        get coefficients() { ++reads; return coefficients; },
      };
      const wish = { type: "place" as const, statement: 1, second: null, at };
      const end = { ...wish, statement: 2, second: 2, at: line("place", [0, 0, 0], []) };
      const props = { ...request, start: closed(zero, zero), interval, wishes: [wish, end] };
      const result = AutoMoviePhysicsFlight.fly(props);
      assert.ok(result.success, JSON.stringify(result));
      // One initial value and at most four reads per constant piece.
      assert.ok(reads > 0 && reads <= 1 + 4 * 3 * at.repeats.count, String(reads));
      at.repeats.rise[0] = -1;
      const missed = AutoMoviePhysicsFlight.fly(props);
      assert.ok(!missed.success);
      assert.deepEqual(missed.errors.map(({ kind }) => kind), ["missed"]);
      assert.equal((missed.errors[0]!.value as readonly number[])[1], 1);
    });

    test("counts each fresh predictor once, including an aimed prefix reused by the walk", () => {
      for (const steps of [1, 4, 8]) for (const aim of [false, true]) {
        let reads = 0;
        const end = steps / 60;
        const props: AutoMoviePhysicsFlight.IProps = {
          ...request, interval: { start: 0, end },
          start: aim ? open() : request.start,
          wishes: aim ? [{ type: "place", statement: 7, second: end, at: line("place", [end, 1, 0], []) }] : [],
          outside: reader((_second, _state, out) => { ++reads; out.fill(0); }),
        };
        const { work, counts, scratch } = observe();
        const flight = AutoMoviePhysicsFlight.fly(props, work);
        assert.ok(flight.success);
        assert.deepEqual(counts, { operations: steps, attempts: steps + 2, renewals: 0 });
        assert.deepEqual(scratch, { live: 0, peak: 448, reserved: 5 * steps });
        assert.equal(reads, 2 * steps);
        assert.deepEqual(flight, AutoMoviePhysicsFlight.fly(props));
        assert.equal(reads, 4 * steps);
      }
    });

    test("returns nested buffers on a refused reservation and a failed law", () => {
      for (const reject of [72, undefined]) {
        const { work, scratch } = observe(reject);
        let reads = 0;
        const outside = reader((_second, _state, out) => {
          if (++reads === 2) throw new Error("failed law");
          out.fill(0);
        });
        const props = { ...request, solids: [floor()], outside };
        assert.throws(() => AutoMoviePhysicsFlight.fly(props, work), reject ? /scratch limit/ : /failed law/);
        assert.equal(reads, reject ? 0 : 2);
        // Two poses, a box and either two or five predictor buffers.
        assert.deepEqual(scratch, { live: 0, peak: reject ? 328 : 608, reserved: reject ? 4 : 7 });
      }
    });

    test("charges the exact slide once and releases both reservations on debit failure", () => {
      for (const end of [0.2, 2]) {
        const props = {
          ...request, gravity: vector(0, -9.81), start: closed(vector(0, 0.1), vector(1)),
          interval: { start: 0, end }, solids: [floor()],
        };
        const { work, counts, scratch } = observe();
        const result = AutoMoviePhysicsFlight.fly(props, work);
        assert.deepEqual(result, AutoMoviePhysicsFlight.fly(props));
        assert.ok(result.success);
        assert.deepEqual(result.value.stretches.map(({ kind }) => kind), ["slides"]);
        near(read(result.value, end).place.x, end, 1e-12);
        // One initial gap, one analytic arc and one terminal gap.
        assert.deepEqual(counts, { attempts: 2, renewals: 0, operations: 3 });
        assert.deepEqual(scratch, { live: 0, peak: 160, reserved: 2 });
        const stopped = observe();
        assert.throws(() => AutoMoviePhysicsFlight.fly(props, {
          ...stopped.work,
          debit(resource, count) {
            stopped.work.debit(resource, count);
            if (stopped.counts.operations === 2) throw new Error("operation limit");
          },
        }), /operation limit/);
        assert.equal(stopped.counts.operations, 2);
        assert.deepEqual(stopped.scratch, { live: 0, peak: 160, reserved: 2 });
      }
    });

    test("renews contact solves while following the turn at an edge", () => {
      const props = {
        ...request, gravity: vector(0, -9.81), start: closed(vector(0.995, 0.1), vector(0.6)),
        interval: { start: 0, end: 0.02 },
        solids: [floor({ solid: block(vector(1, 0.5, 1), vector(0, -0.5)) })],
      };
      const { work, counts, scratch } = observe();
      const result = AutoMoviePhysicsFlight.fly(props, work);
      assert.deepEqual(result, AutoMoviePhysicsFlight.fly(props));
      assert.ok(counts.attempts > 3 && counts.renewals > 0);
      replay(props);
      assert.equal(scratch.live, 0);
      const { x, y } = read(result.value, props.interval.end).place;
      assert.ok(x > 1 && y < 0.1);
      near(Math.hypot(x - 1, y), 0.1, tolerance.distance);
    });

    test("counts shortened predictions without changing the findings", () => {
      let reads = 0;
      const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
        even: false, jumps: [], pushes: [], limits: [], release: () => outside,
        read: (second, _state, out) => { ++reads; out.set([10_000 * second, 0, 0, 0, 0, 0]); },
      };
      const props = { ...request, outside };
      const { work, counts, scratch } = observe();
      const flight = AutoMoviePhysicsFlight.fly(props, work);
      const observed = reads;
      assert.ok(counts.renewals > 0);
      assert.ok(counts.attempts > counts.operations + 2);
      assert.ok(reads > 2 * counts.operations);
      assert.deepEqual(scratch, { live: 0, peak: 448, reserved: 5 * counts.operations });
      assert.deepEqual(flight, AutoMoviePhysicsFlight.fly(props));
      assert.equal(reads, 2 * observed);
      replay(props);
    });
  });

  test("a flight walks jumps once and applies simultaneous pushes in law order", (): void => {
    for (const count of [16, 32]) {
      let visits: number = 0;
      const times = Array.from({ length: count }, (_, i) => (i + 1) / 256);
      const jumps = new Proxy(times, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
          return Reflect.get(target, key);
        },
      });
      const order: number[] = [];
      const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
        even: true, jumps, limits: [], release: () => outside, read: (_second, _state, out) => { out.fill(0); },
        pushes: [1, 0, 1].map((slot, statement) => ({
          statement,
          get second() {
            ++visits;
            return times[slot];
          },
          read: (_root, out) => {
            order.push(statement);
            out.set([1, 0, 0, 0, 0, 0]);
          },
        })),
      };
      const ways = fallFreely({
        mass: 1, gravity: zero, outside, body: {
          firm: true, stands: () => true,
          read: (_second, out) => out.set([0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0]),
        },
      }, Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0), 0, count / 256);
      assert.deepEqual(ways.map(({ end }) => end), times);
      assert.deepEqual(order, [1, 0, 2]);
      assert.ok(visits <= 2 * count + 3, String(visits));
    }
  });

  test("matches fresh flight pieces and findings after editing a target and restoring it", () => {
    const at = line("place", [4, 1, 0], [0, 0, 0]);
    const wish = { type: "place" as const, statement: 3, second: 1, at };
    const run = () => ask({ wishes: [wish] });
    const original = run();
    for (const x of [4, -2, 4]) {
      at.coefficients[0] = x;
      const result = run();
      assert.deepEqual(result, ask({ wishes: [{
        ...wish, at: line("place", [x, 1, 0], [0, 0, 0]),
      }] }));
      near(result.value.start.linear.x, x, 1e-9);
      if (x === 4) assert.deepEqual(result, original);
    }
  });

  test("a place at a second fixes the begin", (): void => {
    const { start } = fly({ interval: { start: 0, end: 1 }, wishes: [{ type: "place", statement: 3, second: 1, at: line("place", [4, 1, 0], [0, 0, 0]) }] });
    assert.ok(Math.abs(start.linear.x - 4) < 1e-9 && Math.abs(start.linear.y - 4.905) < 1e-9);
  });

  test("a place that moves is met where it will be", (): void => {
    const { start } = fly({ interval: { start: 0, end: 1 }, wishes: [{ type: "place", statement: 3, second: 1, at: line("place", [4, 1, 0], [0, 0, 2]) }] });
    assert.ok(Math.abs(start.linear.x - 4) < 1e-9 && Math.abs(start.linear.z - 2) < 1e-9);
  });

  test("turns are counted beside the shortest one", (): void => {
    const { start } = fly({
      interval: { start: 0, end: 1 }, start: { place: zero, attitude: still, velocity: zero, turning: null },
      wishes: [{ type: "attitude", statement: 4, second: 1, at: line("attitude", [0, 0, 0, 1], [0, 0, 0, 0]), turns: { axis: { x: 1, y: 0, z: 0 }, count: 2 } }],
    });
    assert.ok(Math.abs(start.angular.x - 720) < 0.1 && Math.abs(start.angular.y) < 0.1);
  });

  test("a ball bounces on a plate that nothing moves, and stops at one that can answer", (): void => {
    const own: AutoMoviePhysicsFlight.IBody = { ...slab, solids: ball(0.1, 5, 0.4).solids };
    // It falls 1.22625 metres in half a second and arrives with 4.905 metres per second.
    const start = closed(vector(0, 1.32625), zero);
    const bounced = fly({ body: own, start, solids: [floor()] });
    assert.equal(bounced.stopped, null);
    near(bounced.touches[0].second, 0.5, tolerance.time);
    // It rises with half the speed, so the second touch follows half a second later.
    near(bounced.touches[1].second, 1, tolerance.time);
    const { stopped } = fly({ body: own, start, solids: [floor({ keeps: false })] });
    assert.ok(stopped);
    near(stopped.second, 0.5, tolerance.time);
    assert.equal(stopped.impulse, null);
  });

  test.each([
    { height: 1 / 512, end: 19 / 512, hits: 1 },
    { height: 1 / 512, end: 7 / 128, hits: 2 },
    { height: 9 / 4096, end: 7 / 128, hits: 2 },
  ].flatMap((row) => [-1, 0, 1].map((ulp) => ({ ...row, ulp }))))(
    "an exact outgoing contact returns from a low hop at the ballistic time and energy h=$height end=$end ulp=$ulp",
    ({ height, end, hits, ulp }) => {
      const radius = 1 / 8, mass = 2, g = 8, e = 1 / 2;
      const centre = radius + height;
      // The drops take sqrt(2)/64 and 3/128 seconds. The original
      // 19/512 horizon ends between the first peak and the second hit.
      const start = ulp === 0 ? centre : AutoMovieGeometryMath.adjacentFloat64(centre, ulp > 0);
      const flight = fly({
        body: ball(radius, mass, 0.4), gravity: vector(0, -g),
        interval: { start: 0, end },
        start: closed(vector(0, start), zero), solids: [floor({}, 0, e)],
      });
      assert.equal(flight.touches.length, hits, JSON.stringify(flight.touches));
      let incoming = Math.sqrt(2 * g * (start - radius));
      let impact = incoming / g;
      for (const [i, touch] of flight.touches.entries()) {
        assert.ok(touch.second > (flight.touches[i - 1]?.second ?? 0));
        near(touch.second, impact, tolerance.time);
        const outgoing = e * incoming;
        const rise = outgoing * outgoing / (2 * g);
        assert.ok(rise > tolerance.distance / 10 && rise < tolerance.distance);
        assert.ok(impact + outgoing / g < end);
        const apex = read(flight, impact + outgoing / g);
        near(apex.place.y - radius, rise, tolerance.distance / 10);
        // Energy per unit mass at the apex is e² times the incoming energy.
        near(g * (apex.place.y - radius) + apex.speed.y ** 2 / 2,
          e * e * incoming ** 2 / 2, g * tolerance.distance / 10);
        near(touch.impulse?.y ?? Infinity, mass * (incoming + outgoing), mass * g * tolerance.time);
        impact += 2 * outgoing / g;
        incoming = outgoing;
      }
      assert.ok(impact > end);
    },
  );

  test("a rounded radius sum at departure does not create an extra impact", () => {
    const other = floor({ solid: {
      kind: "sphere", id: "other", material: "stone", radius: 1,
      transform: { position: zero, rotation: still },
    } });
    const centre = 9 / 8, end = 1 / 64;
    // At this centre the rounded sum hides both signs of the true gap.
    for (const delta of [-(2 ** -55), 0, 2 ** -55]) {
      const radius = 1 / 8 + delta;
      assert.equal(1 + radius, centre);
      assert.equal(centre - 1 - radius, delta === 0 ? 0 : -delta);
      const flight = fly({
        body: ball(radius, 2, 0.4), gravity: zero, solids: [other],
        start: closed(vector(0, centre), vector(0, 1)), interval: { start: 0, end },
      });
      assert.deepEqual(flight.touches, []);
      const final = read(flight, end);
      near(final.place.y, centre + end, tolerance.distance / 10);
      near(final.speed.y, 1, tolerance.distance / (10 * end));
    }
  });

  const contactEnd = 1 / 32;
  const threshold = (0.1 * tolerance.distance) / contactEnd;
  const around = [AutoMovieGeometryMath.adjacentFloat64(threshold, false), threshold,
    AutoMovieGeometryMath.adjacentFloat64(threshold, true)];
  test.each([0, 8].flatMap((g) =>
    [0, 2 ** -20, -(2 ** -20), -1, 1, ...around, ...around.map((v) => -v)].map((vertical) => ({ g, vertical }))))(
    "a tangent or slow initial contact never counts twice at the origin g=$g vy=$vertical",
    ({ g, vertical }) => {
      const radius = 1 / 8;
      const flight = fly({
        body: ball(radius, 2, 0.4), gravity: vector(0, -g),
        start: closed(vector(0, radius), vector(1, vertical)),
        interval: { start: 0, end: contactEnd }, solids: [floor()],
      });
      const times = flight.touches.map(({ second }) => second);
      assert.ok(times.every((t, i) => t >= 0 && (!i || t > times[i - 1]!)), JSON.stringify(times));
      if (vertical < -threshold) {
        assert.deepEqual(times, [0]);
        near(flight.touches[0]!.impulse?.y ?? Infinity, -3 * vertical, 16 * Number.EPSILON * Math.abs(vertical));
      } else assert.deepEqual(times, []);
      if (Math.abs(vertical) === 1) {
        const outgoing = vertical < 0 ? -vertical / 2 : vertical;
        const final = read(flight, contactEnd);
        near(final.place.y, radius + outgoing * contactEnd - g * contactEnd ** 2 / 2, tolerance.distance / 10);
        near(final.speed.y, outgoing - g * contactEnd, tolerance.distance / (10 * contactEnd));
      }
    },
  );

  test("under any weight the way obeys the fall and gets to its place", (): void => {
    const next = draw(7);
    for (const gravity of [zero, vector(0, -1.6), vector(0, -9.81), vector(3, -8, 2)])
      for (let count: number = 0; count < 50; ++count) {
        const [from, to] = [0, 1].map(() => vector(10 * next() - 5, 10 * next() - 5, 10 * next() - 5));
        const end = 0.1 + 2 * next();
        const flight = fly({ gravity, interval: { start: 0, end }, start: open(from), wishes: [{ type: "place", statement: 1, second: end, at: line("place", [to.x, to.y, to.z], []) }] });
        for (const second of [0, end / 3, end]) {
          const state = read(flight, second, second === 0 ? "right" : "left");
          const way = AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(from, flight.start.linear, second), gravity, (second * second) / 2);
          near(AutoMovieGeometryVector3.distance(state.place, way), 0, 1e-9);
          near(AutoMovieGeometryVector3.distance(state.speed, AutoMovieGeometryVector3.addScaled(flight.start.linear, gravity, second)), 0, 1e-9);
          if (second === end) near(AutoMovieGeometryVector3.distance(state.place, to), 0, 1e-9);
        }
      }
  });

  test("a centre of mass aside of the root carries the root around itself", (): void => {
    // It turns by 90 degrees about Z, so the centre lies above the root and no longer before it.
    const body: AutoMoviePhysicsFlight.IBody = { ...slab, shape: [{ ...slab.shape[0], centre: vector(0.4) }] };
    const flight = fly({
      body, interval: { start: 0, end: 1 }, start: { ...open(zero), turning: vector(0, 0, 90) },
      wishes: [{ type: "place", statement: 1, second: 1, at: line("place", [2, 0, 0], []) }],
    });
    near(AutoMovieGeometryVector3.distance(read(flight, 1).place, vector(2)), 0, 1e-4);
    // The centre goes from 0.4 to 2 along X and rises by 0.4 and by half of the fall.
    const { linear } = flight.start;
    near(linear.x, 1.6, 1e-4);
    near(linear.y + (Math.PI / 2) * 0.4, 0.4 + 4.905, 1e-4);
  });

  test("a body turns evenly in the air, whatever its shape", (): void => {
    const changes = Array.from({ length: 11 }, (_, k): AutoMoviePhysicsFlight.IShape => ({ second: k / 5, centre: zero, inertia: Float64Array.of(1, 2, 3 - k / 10, 0, 0, 0), inner: zero }));
    for (const shape of [slab.shape, changes])
      for (const turning of [vector(4, 0.02, 0.01), vector(0.02, 4, 0.01), vector(1, -2, 3)]) {
        const flight = fly({ body: { ...slab, shape }, start: closed(zero, zero, AutoMovieGeometryVector3.scale(turning, AutoMovieGeometryMath.degrees(1))) });
        for (const second of [0.3, 1, 2])
          near(apart(read(flight, second).attitude, AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.scale(turning, second))), 0, AutoMovieGeometryMath.radians(0.1));
      }
  });

  test("a body whose shape changes leaves so that it arrives in the wanted attitude", (): void => {
    // Its centre and its inertia come and go, which changes nothing of an even turn.
    const shape = Array.from({ length: 21 }, (_, k): AutoMoviePhysicsFlight.IShape => {
      const part = AutoMovieGeometryMath.sin((Math.PI * k) / 20);
      return { second: k / 20, centre: vector(0.03 * part), inertia: Float64Array.of(1 - 0.3 * part, 6 - 3 * part, 6.5 - 3 * part, 0.2 * part, 0, 0.1 * part), inner: zero };
    });
    const target = AutoMovieGeometryQuaternion.fromAxisAngleVector(vector(0.3, 0.4, -0.5));
    const curve = line("attitude", [target.x, target.y, target.z, target.w], []);
    for (const turns of [null, { axis: vector(0, 0, 1), count: 1 }, { axis: vector(0, 0, 1), count: -1 }, { axis: vector(0, 0, 1), count: -2 }]) {
      const flight = fly({ body: { ...slab, shape }, interval: { start: 0, end: 1 }, start: { ...open(), velocity: zero, turning: null }, wishes: [{ type: "attitude", statement: 1, second: 1, at: curve, turns }] });
      near(apart(read(flight, 1).attitude, target), 0, AutoMovieGeometryMath.radians(0.1));
      // The turns about the axis, summed over the stored curve. The turn to the target carries that axis along, so they miss a whole number.
      let angle: number = 0;
      // The curve of the quaternion has no jump, so its sign at the end tells an odd number from an even one.
      let side: number = 1;
      for (let second: number = 0.0005; second < 1; second += 0.001) {
        const [now, next] = [read(flight, second), read(flight, Math.min(1, second + 0.001))];
        angle += 0.001 * now.turning.z;
        side *= Math.sign(now.attitude.x * next.attitude.x + now.attitude.y * next.attitude.y + now.attitude.z * next.attitude.z + now.attitude.w * next.attitude.w);
      }
      const { x, y, z, w } = read(flight, 1).attitude;
      near(angle, -0.5 + 2 * Math.PI * (turns?.count ?? 0), Math.PI);
      assert.equal(side * Math.sign(x * target.x + y * target.y + z * target.z + w * target.w), (turns?.count ?? 0) % 2 === 0 ? 1 : -1);
    }
  });

  test("a ball that slides rolls with the share of its speed that its inertia leaves", (): void => {
    const [speed, radius] = [3, 0.1];
    for (const share of [2 / 5, 2 / 3])
      for (const friction of [0.05, 0.2, 1]) {
        const flight = fly({ body: ball(radius, 5, share), interval: { start: 0, end: 4 }, start: closed(vector(0, radius), vector(speed)), solids: [floor({}, friction)] });
        assert.deepEqual(flight.stretches.map(({ kind }) => kind), ["slides", "rolls"]);
        near(flight.stretches[0].interval.end, speed / (friction * 9.81 * (1 + 1 / share)), tolerance.time);
        const now = read(flight, 3.9);
        near(now.speed.x, speed / (1 + share), 1e-6);
        near(now.turning.z, -speed / (1 + share) / radius, 0.01 * (speed / radius));
      }
  });

  test.each([2, 4])("a stationary or uniformly translating face needs one reading of rolling resistance for %i seconds", (end) => {
    const body = ball(0.1, 5, 0.4);
    const start = closed(vector(0, 0.1), vector(3));
    for (const belt of [0, 0.25]) {
      let reads = 0;
      const ground = {
        ...floor({ place: line("place", [0, 0, 0], [belt]) }, 0.2),
        get rolling() {
          ++reads;
          return 0;
        },
      };
      const flown = fly({ body, interval: { start: 0, end }, start, solids: [ground] });
      const change = (3 - belt) / (0.2 * 9.81 * 3.5);
      const speed = belt + (3 - belt) / 1.4;
      assert.deepEqual(flown.stretches.map(({ kind }) => kind), ["slides", "rolls"]);
      near(flown.stretches[0]!.interval.end, change, tolerance.time);
      assert.equal(reads, 1);
      for (const side of ["left", "right"] as const) {
        const joined = read(flown, flown.stretches[0]!.interval.end, side);
        near(joined.speed.x, speed, 1e-6);
        near(joined.turning.z, -(speed - belt) / 0.1, 1e-6);
      }
      const last = read(flown, end);
      near(last.place.x, change * (3 + speed) / 2 + (end - change) * speed, tolerance.distance);
      near(last.place.y, 0.1, tolerance.distance);
      near(last.speed.x, speed, 1e-6);
    }
    // Positive control: a non-uniformly accelerating face cannot use the inertial closed form.
    let accelReads = 0;
    const accelerating = {
      ...floor({ place: { ...line("place", [0, 0, 0], [0.25]), coefficients: Float64Array.of(0, 0.25, 0.05, 0, 0, 0, 0, 0, 0, 0, 0, 0) } }, 0.2),
      get rolling() {
        ++accelReads;
        return 0;
      },
    };
    const flownAccel = fly({ body, interval: { start: 0, end }, start, solids: [accelerating] });
    assert.ok(flownAccel.stretches.length > 0);
    assert.ok(accelReads > 1);
  });

  test("a rolling ball comes to rest by its rolling friction and stays", (): void => {
    const [radius, rolling, speed] = [0.1, 0.02, 1];
    const pull = ((rolling / radius) * 9.81) / 1.4;
    const flight = fly({ body: ball(radius, 5, 0.4), interval: { start: 0, end: 3 }, start: closed(vector(0, radius), vector(speed), vector(0, 0, AutoMovieGeometryMath.degrees(-speed / radius))), solids: [floor({ rolling }, 0.5)] });
    assert.deepEqual(flight.stretches.map(({ kind }) => kind), ["rolls", "rests"]);
    near(flight.stretches[0].interval.end, speed / pull, tolerance.time);
    near(read(flight, 3).place.x, (speed * speed) / (2 * pull), tolerance.distance);
  });

  test("a spin about the normal goes on, or is braked by a touch that gives way", (): void => {
    const [radius, turning] = [0.1, 4];
    const start = closed(vector(0, radius), zero, vector(0, AutoMovieGeometryMath.degrees(turning)));
    assert.deepEqual(fly({ body: ball(radius, 5, 0.4), start, solids: [floor({}, 0.5)] }).stretches.map(({ kind }) => kind), ["spins"]);
    const compliance = 1e-6;
    const press = 5 * 9.81;
    const brake = ((2 / 3) * 0.5 * press * Math.sqrt(2 * radius * press * compliance)) / (0.4 * 5 * radius * radius);
    const { stretches } = fly({ body: ball(radius, 5, 0.4), start, solids: [floor({ response: { friction: 0.5, restitution: 0, stated: true, compliance } })] });
    assert.deepEqual(stretches.map(({ kind }) => kind), ["spins", "rests"]);
    near(stretches[0].interval.end, turning / brake, 1e-3);
  });

  test("a ball slides with the friction in motion and rolls as long as that at rest bears it", (): void => {
    const [speed, radius, friction, sliding] = [3, 0.1, 0.5, 0.2];
    const response = { friction, sliding, restitution: 0, stated: true, compliance: null };
    const level = fly({ body: ball(radius, 5, 0.4), interval: { start: 0, end: 4 }, start: closed(vector(0, radius), vector(speed)), solids: [floor({ response })] });
    assert.deepEqual(level.stretches.map(({ kind }) => kind), ["slides", "rolls"]);
    near(level.stretches[0].interval.end, speed / (sliding * 9.81 * 3.5), tolerance.time);
    // At 45 degrees a roll asks for 2 / 7 of the push.
    const angle = AutoMovieGeometryMath.radians(45);
    const slope = floor({ response, attitude: line("attitude", [0, 0, AutoMovieGeometryMath.sin(angle / 2), AutoMovieGeometryMath.cos(angle / 2)], []) });
    const flight = fly({ body: ball(radius, 5, 0.4), interval: { start: 0, end: 1 }, start: closed(vector(-radius * AutoMovieGeometryMath.sin(angle), radius * AutoMovieGeometryMath.cos(angle)), zero), solids: [slope] });
    assert.deepEqual(flight.stretches.map(({ kind }) => kind), ["rolls"]);
    const strange = tell({ body: ball(radius, 5, 0.4), interval: { start: 0, end: 4 }, start: closed(vector(0, radius), vector(speed)), solids: [floor({ response: { ...response, friction: sliding, sliding: friction } })] });
    assert.deepEqual(strange.kinds, ["conflict"]);
    near(strange.flight.stretches[0].interval.end, speed / (sliding * 9.81 * 3.5), tolerance.time);
  });

  test("a spin is braked by the patch on which a ball lies in a measured layer", (): void => {
    const [radius, mass, turning, depth, friction] = [0.1, 5, 4, 0.002, 0.5];
    const press = mass * 9.81;
    // The layer gives evenly, so the ball rests where it has pushed away this much of it.
    const steep = press / ((Math.PI * depth * depth * (3 * radius - depth)) / 3);
    const pressed = { area: 0.01, rows: [{ force: steep * 0.01 * 0.001, depth: 0.001 }], greatest: 0.02 };
    const brake = ((2 / 3) * friction * press * Math.sqrt(2 * radius * depth)) / (0.4 * mass * radius * radius);
    const { stretches } = fly({
      body: ball(radius, mass, 0.4), start: closed(vector(0, radius), zero, vector(0, AutoMovieGeometryMath.degrees(turning))),
      solids: [floor({ response: { friction, restitution: 0, stated: true, compliance: null, pressed } })],
    });
    assert.deepEqual(stretches.map(({ kind }) => kind), ["spins", "rests"]);
    near(stretches[0].interval.end, turning / brake, 1e-3);
  });

  test("on a slope a ball rolls while friction bears it, else it slides", (): void => {
    const [radius, share] = [0.1, 0.4];
    for (const friction of [0.1, 0.3])
      for (let degrees: number = 5; degrees <= 60; degrees += 5) {
        const angle = AutoMovieGeometryMath.radians(degrees);
        const [sine, cosine] = [AutoMovieGeometryMath.sin(angle), AutoMovieGeometryMath.cos(angle)];
        // The plate is turned about Z, so it falls toward negative X.
        const slope = floor({ attitude: line("attitude", [0, 0, AutoMovieGeometryMath.sin(angle / 2), AutoMovieGeometryMath.cos(angle / 2)], []) }, friction);
        const flight = fly({ body: ball(radius, 2, share), interval: { start: 0, end: 1 }, start: closed(vector(-radius * sine, radius * cosine), zero), solids: [slope] });
        const rolls = sine / cosine <= (friction * (1 + share)) / share;
        assert.deepEqual(flight.stretches.map(({ kind }) => kind), [rolls ? "rolls" : "slides"]);
        near(AutoMovieGeometryVector3.length(read(flight, 1).speed), rolls ? (9.81 * sine) / (1 + share) : 9.81 * (sine - friction * cosine), 1e-6);
      }
  });

  test("bouncing ends at the sum of its times", (): void => {
    for (const restitution of [0.1, 0.5, 0.8, 0.95]) {
      const flight = fly({ body: ball(0.1, 1, 0.4), interval: { start: 0, end: 30 }, start: closed(vector(0, 1.1), zero), solids: [floor({}, 0.3, restitution)] });
      const fall = Math.sqrt(2 / 9.81);
      const rest = flight.stretches.find(({ kind }) => kind === "rests");
      assert.ok(rest);
      // What is left out rises less than a tenth of the tolerance, and a touch is found up to as far above the floor.
      const error = tolerance.distance / 10;
      const left = (2 * Math.sqrt(2 * 9.81 * error)) / 9.81 / (1 - restitution);
      near(rest.interval.start, fall * (1 + (2 * restitution) / (1 - restitution)), left);
      let [expected, late, speed]: [number, number, number] = [fall, 0, 9.81 * fall];
      for (const { second } of flight.touches) {
        // As long as it rises far above that error, each flight begins and ends by at most that much aside and leaves as much faster.
        if ((speed * speed) / (2 * 9.81) < 10 * error) break;
        late += (3 * error) / speed;
        near(second, expected, late);
        speed *= restitution;
        expected += (2 * speed) / 9.81;
      }
    }
  });

  test("of two solids that it meets at once the first one counts", (): void => {
    const plates = [1, 2].map((body) => floor({ body, keeps: false }));
    for (const solids of [plates, [...plates].reverse()]) {
      // It falls by 1.22625 m, which takes half a second.
      const { value } = ask({ body: ball(0.1, 1, 0.4), start: closed(vector(0, 1.32625), zero), solids });
      assert.equal(value.stopped?.solid, 0);
      near(value.stopped.second, 0.5, tolerance.distance / 4.905);
    }
  });

  test("a touch at the begin of a step reads no solid behind it", (): void => {
    /** Fly into a corner whose wall is met by some metres later than its floor, and count how often the far plate is asked anew. */
    const run = (later: number): { readonly asked: number; readonly touches: AutoMoviePhysicsFlight.IFlight["touches"] } => {
      const log: string[] = [];
      const watch = (name: string, from: readonly number[], rate: readonly number[] = []): IAutoMovieStagedCurve => {
        const { coefficients, ...rest } = line("place", from, rate);
        return { ...rest, get coefficients() { log.push(name); return coefficients; } };
      };
      const { touches } = fly({
        body: ball(0.1, 1, 0.4), gravity: zero, start: closed(vector(0, 1.1), vector(1, -1)),
        solids: [
          floor({ place: watch("floor", [0, 0, 0]) }),
          floor({ solid: block(vector(0.5, 60, 60), vector(1.6 + later, 0, 0)), place: watch("wall", [0, 0, 0]) }),
          // One that stands so far away is left out by its box alone.
          floor({ place: watch("plate", [0, 500, 0], [0, 0, 0.01]) }),
        ],
      });
      return { asked: log.filter((name, index) => name === "plate" && log[index - 1] !== name).length, touches };
    };
    const [corner, apart] = [run(0), run(0.01)];
    for (const [{ touches }, second] of [[corner, 1], [apart, 1.01]] as const) {
      assert.deepEqual(touches.map(({ solid }) => solid).sort(), [0, 1]);
      near(touches[1]!.second, second, tolerance.distance / 10);
    }
    // Between both touches there is time to meet the plate only where they are apart.
    assert.equal(corner.asked, apart.asked - 1);
  });

  test("a pass over a floor exists for every duration", (): void => {
    const [height, radius, length] = [1, 0.12, 4];
    for (const friction of [0, 0.6])
      for (const end of [0.3, 0.573, 0.903, 1.6]) {
        const flight = fly({
          body: ball(radius, 0.6, 2 / 3), interval: { start: 0, end }, start: open(vector(0, height + radius)), solids: [floor({}, friction)],
          wishes: [{ type: "touch", statement: 1, solid: 0 }, { type: "place", statement: 2, second: end, at: line("place", [length, height + radius, 0], []) }],
        });
        near(AutoMovieGeometryVector3.distance(read(flight, end).place, vector(length, height + radius)), 0, 1e-3);
        const [{ second }] = flight.touches;
        // Down to the floor, and up again with half of the speed there.
        const { linear } = flight.start;
        near(height + linear.y * second - 4.905 * second * second, 0, 1e-3);
        near(-0.5 * (linear.y - 9.81 * second) * (end - second) - 4.905 * ((end - second) * (end - second)), height, 3e-3);
        if (friction === 0) near(linear.x, length / end, 1e-2);
        else assert.ok(linear.x > length / end);
      }
  });

  test("a resistance stops a body at the depth of its energy, or slows it through a wall", (): void => {
    const [radius, mass, force, speed] = [0.01, 0.025, 300, 60];
    const wall = (thick: number): AutoMoviePhysicsFlight.ISolid => floor({ response: null, resists: force, solid: block(vector(thick / 2, 5, 5), vector(thick / 2)) });
    const start = closed(vector(-1), vector(speed));
    const stuck = fly({ body: ball(radius, mass, 0.4), gravity: zero, interval: { start: 0, end: 1 }, start, solids: [wall(1)] });
    near(read(stuck, 1).place.x, -radius + (mass * speed * speed) / (2 * force), 2e-4);
    assert.equal(stuck.stretches[stuck.stretches.length - 1].kind, "rests");
    const [thick, over] = [0.1, 0.1 + 2 * radius];
    const passed = fly({ body: ball(radius, mass, 0.4), gravity: zero, interval: { start: 0, end: 0.1 }, start, solids: [wall(thick)] });
    const behind = Math.sqrt(speed * speed - (2 * force * over) / mass);
    near(read(passed, 0.1).speed.x, behind, 0.05);
    const time = (1 - radius) / speed + ((speed - behind) * mass) / force;
    near(read(passed, 0.1).place.x, thick + radius + behind * (0.1 - time), 5e-3);
    // Both the way in and the way out are told.
    assert.deepEqual([passed.touches.length, passed.exits.map(({ solid }) => solid), stuck.exits], [1, [0], []]);
    near(passed.exits[0].second, time, 1e-4);
    // One that begins in the middle of the wall has the rest of it before itself.
    const inner = fly({ body: ball(radius, mass, 0.4), gravity: zero, interval: { start: 0, end: 0.1 }, start: closed(vector(0.05), vector(speed)), solids: [wall(thick)] });
    near(read(inner, 0.1).speed.x, Math.sqrt(speed * speed - (2 * force * (0.05 + radius)) / mass), 0.05);
    assert.equal(inner.exits.length, 1);
  });

  test.each([1, 2])("Keep secondary collision checks active during rides and bound interior speed at scale %i", (scale) => {
    const place = line("place", [0, 0, 0], []);
    const coefficients = new Float64Array(36);
    coefficients.set([0, 0, 12 / (scale * scale), -16 / (scale * scale * scale)], 12);
    coefficients.set([1, 0, -12 / (scale * scale), 16 / (scale * scale * scale)], 24);
    const carrier = floor({
      response: "sticks",
      place: { ...place, times: Float64Array.of(0, 0.25 * scale, 0.75 * scale, 1.25 * scale), coefficients },
    });
    const props = {
      body: ball(0.1, 1, 0.4), gravity: zero, interval: { start: 0, end: 1.25 * scale },
      start: closed(vector(0, 0.35), vector(0, -1 / scale)),
    };
    const alone = fly({ ...props, solids: [carrier] });
    near(read(alone, 0.75 * scale).place.x, 1, 1e-7);
    near(read(alone, 1.25 * scale).place.x, 0, 1e-7);
    const wall = floor({ body: 2, keeps: false, solid: block(vector(0.01, 1, 1), vector(0.61)) });
    const flown = fly({ ...props, solids: [carrier, wall] });
    assert.deepEqual(flown.touches.map(({ solid }) => solid), [0]);
    assert.equal(flown.stopped?.solid, 1);
    near(flown.stopped!.second, 0.5 * scale, 1e-7);
  });

  test("the same dart sticks, passes, goes in or bounces as the pair states", (): void => {
    const board = (change: Partial<AutoMoviePhysicsFlight.ISolid>): AutoMoviePhysicsFlight.ISolid =>
      floor({ solid: block(vector(0.02, 1, 1), vector(0.02)), place: line("place", [2, 0, 0], [0, 0, 0.5]), ...change }, 0.3);
    const shoot = (change: Partial<AutoMoviePhysicsFlight.ISolid>): AutoMoviePhysicsFlight.IFlight =>
      fly({ body: ball(0.01, 0.02, 0.4), gravity: zero, interval: { start: 0, end: 1 }, start: closed(zero, vector(10), vector(0, 0, 200)), solids: [board(change)] });
    const stuck = shoot({ response: "sticks" });
    const second = 0.199;
    near(stuck.touches[0].second, second, tolerance.time);
    // It goes on with the board, in the attitude that it had.
    near(AutoMovieGeometryVector3.distance(read(stuck, 1).place, vector(1.99, 0, 0.5 * (1 - second))), 0, 1e-3);
    near(apart(read(stuck, 1).attitude, AutoMovieGeometryQuaternion.fromAxisAngleVector(vector(0, 0, AutoMovieGeometryMath.radians(200 * second)))), 0, AutoMovieGeometryMath.radians(0.1));
    near(stuck.touches[0].impulse!.x, -0.2, 1e-9);
    const through = shoot({ response: null });
    assert.equal(through.touches.length, 0);
    near(read(through, 1).place.x, 10, 1e-9);
    near(read(shoot({}), 1).speed.x, -5, 1e-9);
    const inside = shoot({ response: null, resists: 100 });
    // It is 1 cm deep where its energy is spent, and is carried along from there.
    near(read(inside, 1).place.x, 2, 5e-4);
    near(read(inside, 1).speed.z, 0.5, 1e-6);
  });

  test("analytic flight uses minimal pieces while spin, twist and changed force split explicitly", (): void => {
    // No spin and constant gravity: one quadratic centre is one cubic.
    const straight = fly({ body: ball(0.1, 1, 0.4), gravity: vector(0, -10, 0), interval: { start: 0, end: 1 }, start: closed(vector(0, 1), vector(1)) });
    const straightPlace = straight.pieces.place;
    const straightAttitude = straight.pieces.attitude;
    assert.ok(straightPlace && straightAttitude);
    assert.equal(straightPlace.times.length, 2);
    assert.equal(straightAttitude.times.length, 2);
    // One and two whole turns split at WIDEST = 2π/3 (turning is stated in degrees/s).
    for (const turns of [1, 2]) {
      const omega = 360 * turns;
      const spun = fly({
        body: ball(0.1, 1, 0.4), gravity: zero, interval: { start: 0, end: 1 },
        start: closed(vector(0, 1), zero, vector(0, 0, omega)),
      });
      const spunPlace = spun.pieces.place;
      assert.ok(spunPlace);
      const pieces = spunPlace.times.length - 1;
      assert.ok(pieces >= Math.ceil((2 * Math.PI * turns) / ((2 * Math.PI) / 3)), `turns=${turns}, pieces=${pieces}`);
    }
  });

  test("a ballistic ceiling approach meets at the smaller root, with clear sides and a miss above the apex", (): void => {
    const radius = 0.1;
    const ceiling = floor({
      solid: block(vector(60, 0.5, 60), vector(0, 2.5, 0)),
      response: { friction: 0, restitution: 0.5, stated: true, compliance: null },
    });
    const flight = fly({
      body: ball(radius, 1, 0.4), gravity: vector(0, -10, 0), interval: { start: 0, end: 1 },
      start: closed(vector(0, 1), vector(0, 5)), solids: [ceiling],
    });
    const smaller = (5 - Math.sqrt(7)) / 10;
    const larger = (5 + Math.sqrt(7)) / 10;
    assert.equal(flight.touches.length, 1);
    near(flight.touches[0]!.second, smaller, tolerance.time);
    assert.ok(larger > smaller && larger < 1);
    const before = read(flight, smaller - 1e-3);
    const after = read(flight, smaller + 1e-3);
    assert.ok(2 - radius - before.place.y > 0, "clear before the first root");
    assert.ok(2 - radius - after.place.y > -1e-3, "not inside after the bounce");
    near(before.speed.y, 5 - 10 * smaller, 0.02);
    assert.ok(after.speed.y < -1, `outgoing speed ${after.speed.y}`);
    near(after.speed.y, -0.5 * (5 - 10 * smaller) - 0.01, 0.02);
    // Above the apex the same launch never reaches the ceiling.
    const miss = fly({
      body: ball(radius, 1, 0.4), gravity: vector(0, -10, 0), interval: { start: 0, end: 1 },
      start: closed(vector(0, 1), vector(0, 3)), solids: [ceiling],
    });
    assert.equal(miss.touches.length, 0);
    assert.equal(miss.stopped, null);
  });

  test("a ball meets a side at the root of its way, an edge behind it, and another ball at their radii", (): void => {
    const [radius, end] = [0.1, 2];
    // Against a plate that is turned about Z and slides along X, the way across it is a parabola.
    for (const [degrees, slide] of [[0, 0], [20, 0], [-35, 1.5]]) {
      const [sine, cosine] = [AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(degrees)), AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(degrees))];
      const plate = floor({ keeps: false, place: line("place", [0, 0, 0], [slide, 0, 0]), attitude: line("attitude", [0, 0, AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(degrees / 2)), AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(degrees / 2))], []) });
      const { stopped } = fly({ body: ball(radius, 1, 0.4), interval: { start: 0, end }, start: closed(vector(0, 3), vector(0.5)), solids: [plate] });
      const [a, b, c] = [-4.905 * cosine, -(0.5 - slide) * sine, 3 * cosine - radius];
      near(stopped!.second, (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a), tolerance.time);
    }
    // Beside the plate the plane of its top is passed first, and the edge is met later or never.
    const table = floor({ keeps: false, solid: block(vector(1, 0.5, 1), vector(0, -0.5)) });
    const beside = (x: number): AutoMoviePhysicsFlight.IFlight => fly({ body: ball(radius, 1, 0.4), interval: { start: 0, end }, start: closed(vector(x, 1), zero), solids: [table] });
    assert.equal(beside(1.1001).stopped, null);
    // Its centre is 0.06 m beside the edge, so it lies 0.08 m above it at the touch.
    near(beside(1.06).stopped!.second, Math.sqrt((2 * 0.92) / 9.81), tolerance.time);
    const other = floor({ keeps: false, solid: { kind: "sphere", id: "other", material: "stone", radius: 0.4, transform: { position: vector(0.3), rotation: still } } });
    near(fly({ body: ball(radius, 1, 0.4), interval: { start: 0, end }, start: closed(vector(0, 3), zero), solids: [other] }).stopped!.second, Math.sqrt((2 * 2.6) / 9.81), tolerance.time);
  });

  test("a body that is no ball is handed on at the touch", (): void => {
    const body: AutoMoviePhysicsFlight.IBody = { ...slab, solids: [block(vector(0.1, 0.1, 0.2), zero)] };
    const box = fly({ body, start: closed(vector(0, 1.32625), zero), solids: [floor()] });
    assert.ok(box.stopped && box.stopped.impulse === null);
    near(box.pieces.interval.end, Math.sqrt((2 * 1.22625) / 9.81), 1e-4);
  });

  test("a ball goes around an edge as long as it is pressed to it, and flies off when it is fast", (): void => {
    const radius = 0.1;
    const plate = floor({ solid: block(vector(1, 0.5, 1), vector(0, -0.5)) });
    const leave = (speed: number): AutoMoviePhysicsFlight.IFlight => fly({ body: ball(radius, 1, 0.4), start: closed(vector(0, radius), vector(speed)), solids: [plate] });
    for (const flight of [leave(0.6), leave(2)]) {
      assert.equal(flight.stopped, null);
      assert.deepEqual(flight.stretches.map(({ kind }) => kind), ["slides", "flies"]);
      // It never goes into the edge.
      for (let second: number = 0; second <= 2; second += 0.01) {
        const { x, y } = read(flight, second).place;
        if (x > 1) assert.ok(AutoMovieGeometryMath.hypot(x - 1, y) >= radius - tolerance.distance);
      }
    }
    // The edge pushes the slow one on.
    assert.ok(read(leave(0.6), 2).speed.x > 0.6);
    near(read(leave(2), 1).place.y, radius - 4.905 * 0.25, 1e-4);
    for (const share of [0.1, 0.5, 0.9]) {
      const second = (30 + share) / 60;
      const speed = 1 / second;
      const result = ask({ body: ball(radius, 1, 0.4), start: closed(vector(0, radius), vector(speed)), solids: [plate] });
      assert.ok(result.success);
      assert.deepEqual(result.warnings ?? [], []);
      const flight = result.value;
      assert.deepEqual(flight.stretches.map(({ kind }) => kind), ["slides", "flies"]);
      near(flight.stretches[0]!.interval.end, second, 1e-12);
      near(read(flight, second + 1).place.y, radius - 4.905, 1e-11);
      near(read(flight, second + 1).place.x, 1 + speed, 1e-11);
    }
  });

  /** A frictionless floor whose height follows points along X, as a mesh of flat faces. */
  const relief = (profile: readonly (readonly [x: number, y: number])[]): AutoMoviePhysicsFlight.ISolid => floor({
    solid: {
      kind: "mesh", id: "relief", material: "stone", closed: false, transform: { position: zero, rotation: still },
      positions: Float64Array.from(profile.flatMap(([x, y]) => [x, y, -1, x, y, 1])),
      indices: Uint32Array.from(profile.slice(1).flatMap((_, k) => [2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 2, 2 * k + 1, 2 * k + 3])),
    },
  });
  /** A ball of 5 cm that slides along X with 10 m/s, which is a sixth of a metre in each picture. */
  const slide = (profile: readonly (readonly [x: number, y: number])[], end: number): AutoMoviePhysicsFlight.IFlight =>
    fly({ body: ball(0.05, 1, 0.4), interval: { start: 0, end }, start: closed(vector(0, 0.05), vector(10)), solids: [relief(profile)] });
  /** Whether the ball stays out of a corner of the floor at all times. */
  const clears = (flight: AutoMoviePhysicsFlight.IFlight, [x, y]: readonly [number, number], end: number): void => {
    for (let k: number = 0; k <= 2000; ++k) {
      const { place } = read(flight, (k * end) / 2000);
      assert.ok(AutoMovieGeometryMath.hypot(place.x - x, place.y - y) >= 0.05 - tolerance.distance, `${k}`);
    }
  };

  test.each([0.1, 0.25, 0.5, 0.75, 0.9])("a ridge of the floor turns a ball up, at %f of a picture", (share) => {
    const ridge = [(3 + share) / 6, 0.01] as const;
    // It touches the top 3 cm before it with the normal (-3 / 5, 4 / 5), and keeps the speed across that.
    const met = (ridge[0] - 0.03) / 10;
    const end = met + 0.05;
    const flight = slide([[-1, 0], [ridge[0] - 0.001, 0], ridge, [ridge[0] + 0.001, 0], [3, 0]], end);
    clears(flight, ridge, end);
    assert.deepEqual(flight.stretches.map(({ kind }) => kind), ["slides", "flies"]);
    near(flight.stretches[0]!.interval.end, met, tolerance.time);
    const { speed } = read(flight, end);
    near(speed.x, 6.4, 0.05);
    near(speed.y, 4.8 - 9.81 * 0.05, 0.05);
  });

  test("a ridge below what counts as met does not turn the ball", (): void => {
    for (const share of [0.25, 0.75]) {
      const at = (3 + share) / 6;
      const flight = slide([[-1, 0], [at - 0.001, 0], [at, 0.0003], [at + 0.001, 0], [3, 0]], 0.1);
      assert.deepEqual(flight.stretches.map(({ kind }) => kind), ["slides"]);
      near(read(flight, 0.1).place.x, 1, tolerance.distance);
      near(read(flight, 0.1).speed.x, 10, 1e-6);
    }
  });

  test.each([0.1, 0.25, 0.5, 0.75, 0.9])("a ball flies over a slot of the floor and meets its far side, at %f of a picture", (share) => {
    const wide = 0.04;
    const from = (3 + share) / 6;
    const end = from / 10 + 0.01;
    const flight = slide([[-1, 0], [from, 0], [from, -1], [from + wide, -1], [from + wide, 0], [3, 0]], end);
    // It leaves level at the near side. Where it falls onto the far one its centre is a radius away from that.
    let [apart, met]: [number, number] = [0, wide / 10];
    for (let k: number = 0; k < 60; ++k) {
      const second = (apart + met) / 2;
      if (AutoMovieGeometryMath.hypot(wide - 10 * second, 0.05 - 4.905 * second * second) > 0.05) apart = second;
      else met = second;
    }
    assert.deepEqual(flight.stretches.slice(0, 2).map(({ kind }) => kind), ["slides", "flies"]);
    near(flight.stretches[0]!.interval.end, from / 10, 1e-4);
    near(flight.touches[0]!.second, from / 10 + met, 1e-4);
    near(flight.touches[0]!.point.x, from + wide, tolerance.distance);
    clears(flight, [from, 0], end);
    clears(flight, [from + wide, 0], end);
  });

  /** What acts on a body of one link in still or streaming space. */
  const prepare = (law: AutoMoviePhysicsInfluencePreparing.ILaw, solids: readonly IAutoMovieRigSolid[], mass: number, gravity: IAutoMovieVector3, flow: IAutoMovieRigFlow | null = null): AutoMoviePhysicsInfluencePreparing.IReader => {
    const reader = AutoMoviePhysicsInfluencePreparing.prepare({ laws: [law], gravity, interval: { start: 0, end: 20 }, tolerance: 0.001, body: { body: 0, links: [{ mass, centre: zero, solids, flow, moves: null }] } });
    assert.ok(reader.success);
    return reader.value;
  };
  const base = { statement: 9, during: { start: 0, end: 20 }, size: null, on: [0] };
  const world: AutoMoviePhysicsInfluencePreparing.IFrame = { type: "moves", move: { place: line("place", [0, 0, 0], []), attitude: line("attitude", [0, 0, 0, 1], []) } };
  const air: AutoMoviePhysicsInfluencePreparing.ILaw = { ...base, type: "fluid", surface: world, bounded: false, density: 1.2, viscosity: 0, flow: zero };

  test("in air a ball falls by the closed form of a constant drag number", (): void => {
    const [radius, mass] = [0.1, 0.05];
    const own = ball(radius, mass, 0.4);
    const outside = prepare(air, own.solids, mass, vector(0, -9.81), { drag: 0.5 });
    const flight = fly({ body: own, interval: { start: 0, end: 5 }, start: closed(vector(0, 50), zero), outside });
    // The air bears it by its weight.
    const displaced = 1.2 * (4 / 3) * Math.PI * radius * radius * radius;
    const pull = (mass - displaced) * 9.81;
    const last = Math.sqrt(pull / (0.5 * 1.2 * 0.5 * Math.PI * radius * radius));
    for (const second of [0.5, 2, 5]) {
      const t = (pull * second) / (mass * last);
      const cosh = (AutoMovieGeometryMath.exp(t) + AutoMovieGeometryMath.exp(-t)) / 2;
      near(read(flight, second).place.y, 50 - ((last * last * mass) / pull) * AutoMovieGeometryMath.log(cosh), 1e-3);
    }
  });

  test("a throw through air gets to its place", (): void => {
    const own = ball(0.12, 0.6, 2 / 3);
    const outside = prepare({ ...air, flow: vector(-3, 0, 2) }, own.solids, 0.6, vector(0, -9.81));
    const wish: AutoMoviePhysicsFlight.IWish = { type: "place", statement: 1, second: 1.2, at: line("place", [9, 2, 1], [0.5]) };
    const flight = fly({ body: own, interval: { start: 0, end: 1.2 }, start: open(), outside, wishes: [wish] });
    near(AutoMovieGeometryVector3.distance(read(flight, 1.2).place, vector(9.6, 2, 1)), 0, 1e-3);
    // Against the wind it leaves faster than without air.
    assert.ok(flight.start.linear.x > 9.6 / 1.2 + 0.1);
    // To rise by 3 m it needs more than without air, and gets there.
    const high = fly({ body: own, interval: { start: 0, end: 1 }, start: open(), outside, wishes: [{ type: "height", statement: 1, above: 3 }] });
    assert.ok(high.start.linear.y > Math.sqrt(6 * 9.81));
    near(Math.max(...Array.from({ length: 1001 }, (_, k) => read(high, k / 1000).place.y)), 4, 1e-3);
  });

  test("in a field with a centre a body keeps its circle", (): void => {
    // At 2 m with the strength 32 it needs 4 m/s, and one turn takes pi seconds.
    const outside = prepare({ ...base, type: "field", in: world, even: null, central: 32 }, [], 5, zero);
    const flight = fly({ gravity: zero, interval: { start: 0, end: 2 * Math.PI }, start: closed(vector(2), vector(0, 4)), outside });
    for (const share of [1, 2, 3, 4]) {
      const angle = share * Math.PI;
      near(AutoMovieGeometryVector3.distance(read(flight, angle / 2).place, vector(2 * AutoMovieGeometryMath.cos(angle), 2 * AutoMovieGeometryMath.sin(angle))), 0, 2e-3);
    }
  });

  test("an even field is one more weight, and assumes a mass that nobody states", (): void => {
    const outside = prepare({ ...base, type: "field", in: world, even: vector(2), central: 0 }, [], 5, vector(0, -9.81));
    const flight = fly({ start: closed(zero, zero), outside });
    near(AutoMovieGeometryVector3.distance(read(flight, 2).place, vector(4, -19.62)), 0, 1e-9);
    const high = fly({ start: open(zero), outside, wishes: [{ type: "height", statement: 1, above: 4.905 }] });
    near(AutoMovieGeometryVector3.distance(read(high, 1).place, vector(1, 4.905)), 0, 1e-9);
    near(AutoMovieGeometryVector3.distance(read(high, 2).place, vector(4, 0)), 0, 1e-9);
    // It pulls with 10 newtons. Of a body without a solid one kilogram is assumed.
    const light = tell({ body: { ...slab, mass: null }, start: closed(zero, zero), outside });
    assert.deepEqual([light.kinds, light.value], [["missing"], [0, 1]]);
    near(AutoMovieGeometryVector3.distance(read(light.flight, 2).place, vector(20, -19.62)), 0, 1e-9);
    // Under its weight alone nothing asks for the mass.
    fly({ body: { ...slab, mass: null }, start: closed(zero, zero, vector(0, 0, 30)) });
  });

  test("a tie that is pulled too hard lets go on the way", (): void => {
    // Two metres long, it pulls 250 newtons for each metre more, and lets go at 40: 0.16 metres deeper.
    const outside = prepare({
      ...base, type: "tie", a: { type: "moves", move: { place: line("place", [0, 3, 0], []), attitude: line("attitude", [0, 0, 0, 1], []) } }, over: [],
      b: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
      length: { kind: "scalar", width: 1, times: Float64Array.of(0, 20), coefficients: Float64Array.of(2, 0, 0, 0) }, stretch: 500, damping: 0, breaks: 40,
    }, [], 5, vector(0, -9.81));
    const flight = fly({ start: closed(vector(0, 1), zero), outside });
    assert.deepEqual(flight.parted.map(({ statement }) => statement), [9]);
    const [{ second }] = flight.parted;
    near(read(flight, second).place.y, 1 - 0.16, 1e-3);
    // What the weight did less what the tie took is its speed there, and from there on it falls.
    const speed = Math.sqrt(2 * 9.81 * 0.16 - (250 * 0.16 * 0.16) / 5);
    near(read(flight, 1).place.y, 1 - 0.16 - speed * (1 - second) - 4.905 * ((1 - second) * (1 - second)), 3e-3);
  });

  test("what cannot be is told with the number that would do, beside the nearest flight", (): void => {
    const goal = (statement: number, second: number | null, place: readonly number[]): AutoMoviePhysicsFlight.IWish => ({ type: "place", statement, second, at: line("place", place, []) });
    // Over 10 m on one level at least the root of 10 g is needed.
    const least = Math.sqrt(98.1);
    const slow = tell({ start: open(zero), wishes: [{ type: "speed", statement: 1, least: 0, most: 9.8 }, goal(2, null, [10, 0, 0])] });
    assert.deepEqual(slow.kinds, ["conflict"]);
    near(slow.value[2], least, 1e-6);
    near(AutoMovieGeometryVector3.length(slow.flight.start.linear), least, 1e-6);
    near(AutoMovieGeometryVector3.distance(read(slow.flight, Math.sqrt(20 / 9.81)).place, vector(10)), 0, 1e-3);
    const { linear } = fly({ start: open(zero), wishes: [{ type: "speed", statement: 1, least: 0, most: least + 1e-3 }, goal(2, null, [10, 0, 0])] }).start;
    near(AutoMovieGeometryVector3.length(linear), least, 1e-3);
    // With a given begin nobody else decides it, so the place is missed.
    const past = tell({ start: closed(zero, vector(1)), wishes: [goal(2, 1, [10, 0, 0])] });
    assert.deepEqual(past.kinds, ["missed"]);
    near(past.value[1], AutoMovieGeometryMath.hypot(9, 4.905), 1e-9);
    const both = tell({ wishes: [goal(1, 1, [3, 1, 0]), goal(2, 1.5, [3, 9, 0])] });
    assert.deepEqual(both.kinds, ["conflict"]);
    near(AutoMovieGeometryVector3.distance(read(both.flight, 1).place, vector(3, 1)), 0, 1e-9);
    assert.deepEqual(tell({ wishes: [goal(1, 5, [3, 1, 0])] }).kinds, ["range"]);
    // A speed alone goes against the weight.
    const up = tell({ wishes: [{ type: "speed", statement: 1, least: 3, most: 3 }] });
    assert.deepEqual(up.kinds, ["missing"]);
    near(AutoMovieGeometryVector3.distance(up.flight.start.linear, vector(0, 3)), 0, 1e-12);
    // Without a shape it meets nothing, so it goes straight to its place.
    const bare = tell({ wishes: [goal(1, 1, [3, 1, 0]), { type: "touch", statement: 2, solid: 0 }], solids: [floor()] });
    assert.deepEqual([bare.kinds, bare.value], [["missed"], [2, 0]]);
    near(AutoMovieGeometryVector3.distance(read(bare.flight, 1).place, vector(3, 1)), 0, 1e-9);
    // A solid of which no triangle has an area is told, and nothing is met there.
    const thin: IAutoMovieRigSolid = { kind: "mesh", id: "thin", material: "stone", closed: false, positions: Float64Array.of(-1, 0, 0, 0, 0, 0, 1, 0, 0), indices: Uint32Array.of(0, 1, 2), transform: { position: zero, rotation: still } };
    const falling = tell({ body: ball(0.1, 1, 0.4), start: closed(vector(0, 1), zero), solids: [floor({ solid: thin })] });
    assert.deepEqual([falling.kinds, falling.flight.touches], [["range", "missing"], []]);
    const none = tell({ interval: { start: 1, end: 1 } });
    assert.deepEqual([none.kinds, none.flight.pieces.interval], [["range"], { start: 1, end: 1 }]);
    const light = { ...ball(0.1, 1, 0.4), mass: null };
    const falls = tell({ body: light, start: closed(vector(0, 1), zero), solids: [floor()] });
    assert.deepEqual(falls.kinds, ["missing"]);
    assert.ok(falls.flight.touches.length > 0);
  });

  test("a body whose flight ends at a wanted touch is sent there as a ball as wide would be", (): void => {
    const [half, height, length] = [0.1, 1, 4];
    const place: AutoMoviePhysicsFlight.IWish = { type: "place", statement: 1, second: 1, at: line("place", [length, height + half, 0], []) };
    const touch: AutoMoviePhysicsFlight.IWish = { type: "touch", statement: 2, solid: 0 };
    const start = open(vector(0, height + half));
    const cube: AutoMoviePhysicsFlight.IBody = { ...slab, solids: [block(vector(half, half, half), zero)] };
    const ways = [
      { body: cube, solids: [floor()] }, { body: ball(half, 5, 0.4), solids: [floor({ keeps: false })] },
    ].map((given) => tell({ ...given, start, interval: { start: 0, end: 1 }, wishes: [place, touch] }));
    for (const { kinds, value, flight: { stopped, start: { linear } } } of ways) {
      assert.deepEqual([kinds, value], [["undecided"], [2, 1, 0]]);
      // Down to the floor, and with half of the speed up again to its height in what is left of the second.
      const { second } = stopped!;
      near(height + linear.y * second - 4.905 * second * second, 0, 1e-3);
      near(-0.5 * (linear.y - 9.81 * second) * (1 - second) - 4.905 * ((1 - second) * (1 - second)), height, 5e-3);
      near(linear.x, length, 1e-9);
    }
    // What it sticks to is met or passed by, as the text states first.
    const board = floor({ response: "sticks" });
    const stays = tell({ body: ball(half, 5, 0.4), start, solids: [board], interval: { start: 0, end: 1 }, wishes: [touch, place] });
    assert.deepEqual([stays.kinds, stays.flight.touches.length], [["conflict"], 1]);
    near(read(stays.flight, 1).place.x, length / 2, 0.01);
    const passes = tell({ body: ball(half, 5, 0.4), start, solids: [board], interval: { start: 0, end: 1 }, wishes: [place, touch] });
    assert.deepEqual([passes.kinds, passes.flight.touches.length], [["conflict"], 0]);
    near(AutoMovieGeometryVector3.distance(read(passes.flight, 1).place, vector(length, height + half)), 0, 1e-9);
  });

  test("a flight passes one place on the way to another one, also where both move", (): void => {
    // It leaves with (4, 6) metres per second. The first place is on its way at 0.4 seconds alone, the second one at 1.1.
    const speed = vector(4, 6);
    const way = (second: number): IAutoMovieVector3 => AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(vector(0, 1), speed, second), vector(0, -9.81), (second * second) / 2);
    const goal = (statement: number, { x, y, z }: IAutoMovieVector3, rate: readonly number[] = []): AutoMoviePhysicsFlight.IWish => ({ type: "place", statement, second: null, at: line("place", [x, y, z], rate) });
    const [first, second] = [way(0.4), way(1.1)];
    const moved = fly({ wishes: [goal(1, vector(first.x, first.y, -0.8), [0, 0, 2]), goal(2, vector(second.x - 1.1, second.y), [1])] });
    near(AutoMovieGeometryVector3.distance(moved.start.linear, speed), 0, 5e-3);
    near(AutoMovieGeometryVector3.distance(fly({ wishes: [goal(1, first), goal(2, second)] }).start.linear, speed), 0, 1e-9);
    // Its height beside both is one wish too many, unless it is that of the way.
    const height = (above: number): AutoMoviePhysicsFlight.IWish => ({ type: "height", statement: 3, above });
    fly({ wishes: [goal(1, first), goal(2, second), height(36 / 19.62)] });
    const flat = tell({ wishes: [goal(1, first), goal(2, second), height(3)] });
    assert.deepEqual(flat.kinds, ["conflict"]);
    near(AutoMovieGeometryVector3.distance(flat.flight.start.linear, speed), 0, 1e-9);
    const high = tell({ wishes: [height(3), goal(1, first), goal(2, second)] });
    assert.deepEqual(high.kinds, ["conflict"]);
    near(high.flight.start.linear.y, Math.sqrt(6 * 9.81), 1e-9);
    // Straight up over a place and back to the begin.
    near(AutoMovieGeometryVector3.distance(fly({ wishes: [goal(1, vector(0, 2.2)), goal(2, vector(0, 1))] }).start.linear, vector(0, Math.sqrt(2.4 * 9.81))), 0, 1e-9);
    // No way there leads so far aside.
    const aside = tell({ wishes: [goal(1, vector(first.x, first.y, 2), [0.5]), goal(2, second)] });
    assert.deepEqual(aside.kinds, ["conflict"]);
    near(AutoMovieGeometryVector3.distance(read(aside.flight, Math.sqrt((2 * AutoMovieGeometryVector3.distance(second, vector(0, 1))) / 9.81)).place, second), 0, 1e-3);
    // Through air both are still met.
    const own = ball(0.12, 0.6, 2 / 3);
    fly({ body: own, start: open(), outside: prepare(air, own.solids, 0.6, vector(0, -9.81)), wishes: [goal(1, first), goal(2, second)] });
  });

  test("of statements that contradict each other the first in the text counts", (): void => {
    const speed = (statement: number, least: number, most: number): AutoMoviePhysicsFlight.IWish => ({ type: "speed", statement, least, most });
    const along: AutoMoviePhysicsFlight.IWish = { type: "direction", statement: 3, direction: vector(1) };
    const fast = tell({ wishes: [speed(1, 3, 4), speed(2, 6, 7), along] });
    assert.deepEqual([fast.kinds, fast.value], [["conflict"], [2, 3, 4]]);
    near(AutoMovieGeometryVector3.distance(fast.flight.start.linear, vector(3)), 0, 1e-12);
    // A level direction has no highest place above the begin.
    const height: AutoMoviePhysicsFlight.IWish = { type: "height", statement: 4, above: 1 };
    const rises = tell({ wishes: [height, along] });
    assert.deepEqual([rises.kinds, rises.value], [["conflict"], [4, 3]]);
    near(AutoMovieGeometryVector3.distance(rises.flight.start.linear, vector(0, Math.sqrt(2 * 9.81))), 0, 1e-9);
    near(tell({ wishes: [along, speed(1, 3, 3), height] }).flight.start.linear.x, 3, 1e-12);
    assert.deepEqual(tell({ gravity: zero, wishes: [height] }).kinds, ["conflict"]);
    // What lies before the begin is left out, and the rest is done.
    const late = tell({ interval: { start: 1, end: 2 }, wishes: [{ type: "place", statement: 1, second: 0.5, at: line("place", [9, 9, 9], []) }, { type: "place", statement: 2, second: 2, at: line("place", [4, 1, 0], []) }] });
    assert.deepEqual([late.kinds, late.value], [["range"], [1, 0.5, 1]]);
    near(AutoMovieGeometryVector3.distance(read(late.flight, 2).place, vector(4, 1)), 0, 1e-9);
  });

  test("a place at which the body already is asks for a way back to it", (): void => {
    const back: AutoMoviePhysicsFlight.IWish = { type: "place", statement: 1, second: null, at: line("place", [0, 0, 0], []) };
    // Thrown up it is there again when it has fallen as far as it rose.
    fly({ start: closed(zero, vector(0, 5)), wishes: [back] });
    fly({ start: open(zero), wishes: [back, { type: "speed", statement: 2, least: 5, most: 5 }] });
    for (const props of [
      { start: closed(zero, vector(1, 5)) }, { start: open(zero) }, { start: open(zero), gravity: zero },
    ]) assert.deepEqual(tell({ ...props, wishes: [back] }).kinds, ["range"]);
  });

  test("what nobody stated is told as chosen", (): void => {
    const goal = (second: number | null): AutoMoviePhysicsFlight.IWish => ({ type: "place", statement: 1, second, at: line("place", [4, 1, 0], []) });
    assert.deepEqual(fly({ interval: { start: 0, end: 1 }, wishes: [goal(1)] }).chosen, []);
    assert.deepEqual(fly({ wishes: [goal(null)] }).chosen, ["speed"]);
    assert.deepEqual(fly({ start: { ...open(), turning: null }, wishes: [goal(null), { type: "height", statement: 2, above: 1 }] }).chosen, ["turning"]);
    // Faster than the slowest one there is a flat way and a high one.
    assert.ok(fly({ wishes: [goal(null), { type: "speed", statement: 2, least: 7, most: 8 }] }).chosen.includes("time"));
  });

  test("a finding names the statement that is missed and the one that decided the begin", (): void => {
    const goal = (statement: number, second: number, place: readonly number[]): AutoMoviePhysicsFlight.IWish => ({ type: "place", statement, second, at: line("place", place, []) });
    const { value } = tell({ wishes: [goal(1, 1, [3, 1, 0]), goal(2, 1.5, [3, 9, 0]), { type: "speed", statement: 3, least: 0, most: 100 }] });
    assert.deepEqual(value.slice(0, -1), [2, 1]);
  });

  test("a flight of another size is the same flight", (): void => {
    const own = (size: number): AutoMoviePhysicsFlight.IFlight => {
      const pace = Math.sqrt(size);
      return fly({
        body: ball(0.1 * size, 1, 0.4), tolerance: { distance: 0.001 * size, angle: 0.1, time: 0.001 * pace }, interval: { start: 0, end: 1.5 * pace },
        start: closed(vector(0, size), vector(2 * pace), vector(0, 0, 300 / pace)), solids: [floor({ solid: block(vector(60 * size, size, 60 * size), vector(0, -size)) }, 0.3)],
      });
    };
    const plain = own(1);
    for (const size of [0.01, 100]) {
      const other = own(size);
      assert.deepEqual(other.stretches.map(({ kind }) => kind), plain.stretches.map(({ kind }) => kind));
      for (const second of [0.3, 0.9, 1.5])
        near(AutoMovieGeometryVector3.distance(AutoMovieGeometryVector3.scale(read(other, second * Math.sqrt(size)).place, 1 / size), read(plain, second).place), 0, tolerance.distance);
    }
  });

  test("the same request gives the same bits", (): void => {
    const [first, second] = [0, 1].map(() => fly({ body: ball(0.1, 1, 0.4), start: closed(vector(0, 1), vector(1, 0, 0.3), vector(20, 40, 60)), solids: [floor({}, 0.4)] }));
    assert.deepEqual(first, second);
  });

  test("a start attitude of length 0 is told, and the body flies from the attitude of its rest", (): void => {
    const start = closed(vector(0, 1), vector(1, 0, 0.3), vector(20, 40, 60));
    const { flight, kinds } = tell({ start: { ...start, attitude: { x: 0, y: 0, z: 0, w: 0 } } });
    assert.deepEqual(kinds, ["range"]);
    assert.deepEqual(flight, fly({ start }));
  });

  test("an interval whose length overflows is told, and the body stands at its begin", (): void => {
    const { flight, kinds } = tell({ start: closed(vector(0, 1), zero), interval: { start: -1e308, end: 1e308 } });
    assert.deepEqual(kinds, ["range"]);
    assert.deepEqual(flight.pieces.interval, { start: -1e308, end: -1e308 });
  });

  /** All that is told of a flight. */
  const kindsOf = (props: Partial<AutoMoviePhysicsFlight.IProps>): readonly string[] => {
    const flight = ask(props);
    return [...(flight.success ? [] : flight.errors), ...(flight.warnings ?? [])].map(({ kind, severity }) => `${kind} ${severity}`);
  };
  const ESTIMATED: readonly string[] = ["undecided warning"];

  test("a force that stays the same for a part of the time leaves nothing open", (): void => {
    // It pulls with 2 m/s² from 0.2 to 0.5 seconds, so it ends with 0.6 m/s and has moved 0.09 m by then.
    const outside = prepare({ ...base, during: { start: 0.2, end: 0.5 }, type: "field", in: world, even: vector(2), central: 0 }, [], 5, vector(0, -9.81));
    const free = { interval: { start: 0, end: 1 }, start: closed(vector(0, 6), zero), outside };
    assert.deepEqual(kindsOf(free), []);
    near(AutoMovieGeometryVector3.distance(read(fly(free), 1).place, vector(0.09 + 0.6 * 0.5, 6 - 4.905)), 0, tolerance.distance);
    // Behind a touch the steps are formulas too.
    const own = ball(0.1, 5, 0.4);
    const bounced = { ...free, body: own, start: closed(vector(0, 0.5), zero), solids: [floor()] };
    assert.deepEqual(kindsOf(bounced), []);
    assert.ok(fly(bounced).touches.length > 0);
  });

  test("a changing force is proved by its bounds, and warns once without them", (): void => {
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
    const falls = { body: ball(0.1, 1, 0.4), interval: { start: 0, end: 0.5 }, start: closed(vector(0, 9), vector(2)), outside: known };
    assert.deepEqual(kindsOf(falls), []);
    const [slowed, gone] = [1 - Math.exp(-drag * 0.5), (1 - Math.exp(-drag * 0.5)) / drag];
    near(AutoMovieGeometryVector3.distance(read(fly(falls), 0.5).place, vector(2 * gone, 9 - (9.81 / drag) * (0.5 - gone))), 0, tolerance.distance);
    near(read(fly(falls), 0.5).speed.x, 2 * (1 - slowed), 1e-3);
    assert.deepEqual(kindsOf({ ...falls, outside: unknown }), ESTIMATED);
    assert.deepEqual(fly({ ...falls, outside: unknown }), fly(falls));
    // A touch hands on what the steps before it miss, and the bound goes on behind it.
    const bounced = { ...falls, start: closed(vector(0, 0.5), zero), solids: [floor()] };
    assert.deepEqual(kindsOf(bounced), []);
    assert.equal(fly(bounced).touches.length, 1);
    assert.deepEqual(kindsOf({ ...bounced, outside: unknown }), ESTIMATED);
    // An aimed flight with a height and a bounce are found by many trials, and still one warning is left.
    const goal: AutoMoviePhysicsFlight.IWish = { type: "place", statement: 1, second: 0.8, at: line("place", [2, 1.1, 0], []) };
    const aimed = { body: ball(0.1, 1, 0.4), interval: { start: 0, end: 0.8 }, start: open(vector(0, 1.1)), outside: unknown };
    assert.deepEqual(kindsOf({ ...aimed, wishes: [goal] }), ESTIMATED);
    assert.deepEqual(kindsOf({ ...aimed, solids: [floor()], wishes: [{ type: "touch", statement: 2, solid: 0 }, goal] }), ESTIMATED);
    // A new end inside the last step keeps the count but changes the step.
    const end: number = 0.7999;
    const short = { ...aimed, interval: { start: 0, end }, outside: known };
    const ends: number[] = [];
    const varies = known.varies!;
    const counted: AutoMoviePhysicsInfluencePreparing.IReader = {
      ...known, varies: { ...varies, read: (...args) => {
        ends.push(args[1]);
        return varies.read(...args);
      } },
    };
    const cut = ask({ ...short, outside: counted, wishes: [goal] });
    assert.ok(!cut.success);
    assert.deepEqual(cut.errors.map(({ kind, value }) => [kind, value]), [["range", [1, 0.8]]]);
    const check = (flight: AutoMoviePhysicsFlight.IFlight): void => {
      const direct = fly({ ...short, start: closed(vector(0, 1.1), flight.start.linear) });
      near(AutoMovieGeometryVector3.distance(read(flight, end).place, read(direct, end).place), 0, 1e-9);
      assert.ok(ends.some((second) => Math.abs(second - end) < 1e-12));
    };
    check(cut.value);
    ends.length = 0;
    check(fly({ ...short, outside: counted, wishes: [{ type: "height", above: 1.1, statement: 2 }] }));
  });

  test("steps that are formulas leave nothing open on a surface", (): void => {
    const own = ball(0.1, 5, 0.4);
    const angle = AutoMovieGeometryMath.radians(20);
    const [sine, cosine] = [AutoMovieGeometryMath.sin(angle), AutoMovieGeometryMath.cos(angle)];
    const tilted = { attitude: line("attitude", [0, 0, AutoMovieGeometryMath.sin(angle / 2), AutoMovieGeometryMath.cos(angle / 2)], []) };
    const level = closed(vector(0, 0.1), vector(3));
    const across = closed(vector(-0.1 * sine, 0.1 * cosine), vector(0, 0, 2));
    const short = { start: 0, end: 0.4 };
    assert.deepEqual(kindsOf({ body: own, start: level, solids: [floor({ rolling: 0.002 }, 0.3)] }), []);
    // Without friction it runs a parabola over the slope.
    assert.deepEqual(kindsOf({ body: own, interval: short, start: across, solids: [floor(tilted)] }), []);
    const thrown = read(fly({ body: own, interval: short, start: across, solids: [floor(tilted)] }), 0.4);
    near(thrown.place.z, 0.8, 1e-9);
    near(AutoMovieGeometryVector3.length(vector(thrown.speed.x, thrown.speed.y)), 9.81 * sine * 0.4, 1e-6);
    // Along flat triangles the normal is proved to stay.
    assert.deepEqual(kindsOf({ body: ball(0.05, 1, 0.4), interval: { start: 0, end: 0.1 }, start: closed(vector(0, 0.05), vector(10)), solids: [relief([[-1, 0], [3, 0]])] }), []);
  });

  /** Follow a ball over a slope that falls toward negative X by its two laws, in steps so short that their error is none here. */
  const followSlope = (degrees: number, friction: number, share: number, begin: number, end: number): { readonly along: number; readonly across: number } => {
    const angle = AutoMovieGeometryMath.radians(degrees);
    const [draw, press, steps] = [9.81 * AutoMovieGeometryMath.sin(angle), 9.81 * AutoMovieGeometryMath.cos(angle), 40_000];
    const seconds = end / steps;
    // The slip and the turning at the lowest point. The rest of the speed is not changed by friction.
    let [x, z]: [number, number] = [0, begin];
    let [along, across]: [number, number] = [0, 0];
    const part = share / (1 + share);
    const rub = friction * press * (1 + 1 / share);
    for (let k: number = 0; k < steps; ++k) {
      const rate = (a: number, b: number): readonly [number, number] => {
        const size = AutoMovieGeometryMath.hypot(a, b);
        return [draw - (rub * a) / size, -(rub * b) / size];
      };
      const [ax, az] = rate(x, z);
      const [middle, left] = [x + (seconds / 2) * ax, z + (seconds / 2) * az];
      const [bx, bz] = rate(middle, left);
      const second = (k + 0.5) * seconds;
      along += seconds * (part * middle + (draw * second) / (1 + share));
      across += seconds * (part * left + begin * (1 - part));
      [x, z] = [x + seconds * bx, z + seconds * bz];
    }
    return { along, across };
  };

  test("a slip that turns on one flat face is proved, and keeps to the law of friction", (): void => {
    const [radius, share, degrees, end] = [0.1, 0.4, 20, 0.4];
    const angle = AutoMovieGeometryMath.radians(degrees);
    const [sine, cosine] = [AutoMovieGeometryMath.sin(angle), AutoMovieGeometryMath.cos(angle)];
    const attitude = line("attitude", [0, 0, AutoMovieGeometryMath.sin(angle / 2), AutoMovieGeometryMath.cos(angle / 2)], []);
    const given = {
      body: ball(radius, 5, share), interval: { start: 0, end }, start: closed(vector(-radius * sine, radius * cosine), vector(0, 0, 2)),
      // An error of the slip turns a small ball far, so the attitude decides at a tenth of a degree.
      tolerance: { distance: 0.001, angle: 1, time: 0.001 },
    };
    const { along, across } = followSlope(degrees, 0.1, share, 2, end);
    for (const speed of [0, 1.5]) {
      // A plate that slides on evenly carries all of it along.
      const plate = floor({ attitude, place: line("place", [0, 0, 0], [0, 0, speed]) }, 0.1);
      const props = { ...given, start: { ...given.start, velocity: vector(0, 0, 2 + speed) }, solids: [plate] };
      assert.deepEqual(kindsOf(props), [], `${speed}`);
      const { place } = read(fly(props), end);
      near(AutoMovieGeometryVector3.distance(place, vector(-(radius * sine + along * cosine), radius * cosine - along * sine, across + speed * end)), 0, given.tolerance.distance);
    }
    // Flat triangles bear it in the same way.
    const mesh = { ...relief([[-3, 0], [3, 0]]), attitude, response: floor({}, 0.1).response };
    assert.deepEqual(kindsOf({ ...given, solids: [mesh] }), []);
    // On a plate that ends half a metre aside the ball goes over the edge, so nothing of that is proved.
    assert.ok(across > 0.6);
    const narrow = floor({ attitude, solid: block(vector(60, 0.5, 0.5), vector(0, -0.5)) }, 0.1);
    assert.notDeepEqual(kindsOf({ ...given, solids: [narrow] }), []);
  });

  test("steps that depend on their length warn once, and the flight is given", (): void => {
    const own = ball(0.1, 5, 0.4);
    const angle = AutoMovieGeometryMath.radians(20);
    const tilted = { attitude: line("attitude", [0, 0, AutoMovieGeometryMath.sin(angle / 2), AutoMovieGeometryMath.cos(angle / 2)], []) };
    const [sine, cosine] = [AutoMovieGeometryMath.sin(angle), AutoMovieGeometryMath.cos(angle)];
    // It rolls across the slope from the begin on, so its lowest point stands still.
    const rolls = closed(vector(-0.1 * sine, 0.1 * cosine), vector(0, 0, 2), vector(AutoMovieGeometryMath.degrees(20 * cosine), AutoMovieGeometryMath.degrees(20 * sine)));
    const short = { start: 0, end: 0.4 };
    // The push ahead turns with the roll. Integrate the continuous rolling law in the plane independently.
    const rolling = { body: own, interval: short, start: rolls, solids: [floor({ ...tilted, rolling: 0.002 }, 0.5)] };
    const draw: number = (9.81 * sine) / 1.4;
    const rub: number = (9.81 * cosine * 0.002) / (1.4 * 0.1);
    const h: number = short.end / 4000;
    let [x, z, u, v]: [number, number, number, number] = [0, 0, 0, 2];
    for (let step: number = 0; step < 4000; ++step) {
      const rate: number = rub / AutoMovieGeometryMath.hypot(u, v);
      const a: number = u + (draw - rate * u) * h / 2;
      const b: number = v - rate * v * h / 2;
      const middle: number = rub / AutoMovieGeometryMath.hypot(a, b);
      x += a * h;
      z += b * h;
      u += (draw - middle * a) * h;
      v -= middle * b * h;
    }
    assert.deepEqual(kindsOf(rolling), []);
    const expected = vector(-0.1 * sine - x * cosine, 0.1 * cosine - x * sine, z);
    near(AutoMovieGeometryVector3.distance(read(fly(rolling), short.end).place, expected), 0, tolerance.distance);
    // With no force bounds the same roll still requires exactly one warning.
    const unknown: AutoMoviePhysicsInfluencePreparing.IReader = {
      even: false, limits: [], jumps: [], pushes: [], release: () => unknown,
      read: (_second, _state, out): void => { out.fill(0); },
    };
    assert.deepEqual(kindsOf({ ...rolling, outside: unknown }), ESTIMATED);
    // Around the edge of a convex plate the normal turns.
    const plate = floor({ solid: block(vector(1, 0.5, 1), vector(0, -0.5)) });
    assert.deepEqual(kindsOf({ body: ball(0.1, 1, 0.4), start: closed(vector(0, 0.1), vector(0.6)), solids: [plate] }), ESTIMATED);
    // A bump below what counts as met is passed, but it is no flat face.
    const at = 3.25 / 6;
    const bump = relief([[-1, 0], [at - 0.001, 0], [at, 0.0003], [at + 0.001, 0], [3, 0]]);
    assert.deepEqual(kindsOf({ body: ball(0.05, 1, 0.4), interval: { start: 0, end: 0.1 }, start: closed(vector(0, 0.05), vector(10)), solids: [bump] }), ESTIMATED);
  });

  test("a step around an edge or a round solid cuts it by no more than what counts as met", (): void => {
    const radius = 0.1;
    const plate = floor({ solid: block(vector(1, 0.5, 1), vector(0, -0.5)) });
    const dome = floor({ solid: { kind: "sphere", id: "dome", material: "stone", radius: 0.5, transform: { position: zero, rotation: still } } });
    for (const distance of [0.001, 0.0001]) {
      const own = { body: ball(radius, 1, 0.4), tolerance: { distance, angle: 0.1, time: 0.001 } };
      const edge = { ...own, start: closed(vector(0.9, radius), vector(0.5)), solids: [plate] };
      const round = { ...own, interval: { start: 0, end: 0.6 }, start: closed(vector(0, 0.5 + radius), vector(0.5)), solids: [dome] };
      const [around, over] = [ask(edge), ask(round)];
      for (let k: number = 0; k <= 600; ++k) {
        const at = read(around.value, k / 300).place;
        const beside = AutoMovieGeometryMath.hypot(Math.max(0, at.x - 1), at.y);
        const top = read(over.value, k / 1000).place;
        // What may be deeper is told as an error.
        if (around.success) assert.ok(at.y < -radius || beside >= radius - distance, `edge ${distance} ${k}`);
        if (over.success) assert.ok(AutoMovieGeometryVector3.length(top) >= 0.5 + radius - distance, `dome ${distance} ${k}`);
      }
    }
  });

  test("a force too stiff for the least step is told as undecided", (): void => {
    // A violently stiff spatially varying force hits the minimum flight step floor and reports an undecided finding.
    const stiffOutside = {
      jumps: [] as readonly number[],
      pushes: [] as readonly [],
      even: false,
      limits: [] as readonly [],
      read: (_second: number, state: Float64Array, out: Float64Array): void => {
        const x: number = state[0] ?? 0;
        out[0] = 1e6 * x * x;
        out[1] = 0;
        out[2] = 0;
        out[3] = 0;
        out[4] = 0;
        out[5] = 0;
      },
      release: () => stiffOutside,
    };
    const stiffRes = AutoMoviePhysicsFlight.fly({
      body: ball(0.1, 1, 0.4),
      gravity: vector(0, -9.81, 0),
      tolerance,
      interval: { start: 0, end: 0.05 },
      start: closed(vector(0, 1, 0), vector(1, 0, 0), zero),
      wishes: [],
      outside: stiffOutside,
      solids: [],
    });
    assert.equal(stiffRes.success, false);
    assert.ok(stiffRes.errors.some(({ kind }) => kind === "undecided"));
  });
});
