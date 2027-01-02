import type { IAutoMovieResolvedRig, IAutoMovieRigLooseCord, IAutoMovieStagedCurve, IAutoMovieWorkObserver } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseFollowing } from "../../services/AutoMoviePhysicsLooseFollowing";
import { swingChain } from "../test/swingChain";
import { prepareLagMover } from "./prepareLagMover";
import { readMover } from "./readMover";

type IProps = AutoMoviePhysicsLooseFollowing.IProps;

describe("Closed-form cubic followLoose and stationary span skipping", (): void => {
  const zero = { x: 0, y: 0, z: 0 };

  function curve(kind: IAutoMovieStagedCurve["kind"], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: rows.length as 1 | 3 | 4,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.from(rows.flatMap((row) => [0, 1, 2, 3].map((k) => row[k] ?? 0))),
    };
  }

  function makeProps(
    place: readonly (readonly number[])[],
    more: Partial<IAutoMovieRigLooseCord> = {},
    gravity = { x: 0, y: -9.81, z: 0 },
  ): IProps {
    const cord: IAutoMovieRigLooseCord = {
      type: "cord",
      id: "cord",
      closed: false,
      radius: 0.004,
      density: 0.1,
      stretch: null,
      bend: 0,
      twist: 0,
      material: "hemp",
      rest: Float64Array.from([0, 1, 2, 3, 4].flatMap((k) => [0, -k / 4, 0])),
      fixed: [{ link: "root", points: Uint32Array.of(0) }],
      ...more,
    };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "one",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "hemp" }],
        loose: [cord],
      },
      digest: "one",
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: null,
    };
    return {
      bodies: [
        {
          body: 0,
          rig,
          loose: [0],
          pieces: {
            body: 0,
            interval: { start: 0, end: 10 },
            holder: -1,
            place: curve("place", place),
            attitude: curve("attitude", [[0], [0], [0], [1]]),
            coordinates: [],
            still: new Float64Array(0),
          },
        },
      ],
      led: [],
      contacts: [],
      laws: [],
      changes: [],
      gravity,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 5 },
      start: "settled",
    };
  }

  test("a prepared carrier agrees with the original on both sides of knots and on a retry", (): void => {
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3,
      times: Float64Array.of(0, 0.25, 1),
      coefficients: Float64Array.of(0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, -2, 1, 0, 0, 2, 3, 4, 0, 0, 0, 0),
      terminal: Float64Array.of(5, 4, 3),
    };
    const attitude = curve("attitude", [[0, 0.3], [0], [0, 0.9, -0.3], [1]]);
    for (const path of [place, { ...place, repeats: { count: 2, rise: Float64Array.of(1, 0, 0) } }]) {
      const mover = { body: 0, link: 0, move: { place: path, attitude } };
      const read = prepareLagMover(mover, new Float64Array(32));
      for (const t of [-1, 0, 0.25, 0.8, 0.1, 0.25, 1, 1.25, 2, 0.25])
        for (const side of ["left", "right", "left"] as const) {
          const found = readMover(read, null, t, side);
          assert.deepEqual(found, readMover(mover, null, t, side));
          found.fill(0);
        }
    }
  });

  test.each([1, 1 / 60])("standing lag shares the integration rows and releases them on retry for %s seconds", (end) => {
    const input = {
      ...makeProps([[0, 1], [0], [0]], { rest: Float64Array.of(0, 0, 0, 0, -0.5, 0, 0, -1, 0) }),
      interval: { start: 0, end },
    };
    const expected = AutoMoviePhysicsLooseFollowing.follow(input);
    assert.ok(expected.success);
    const stop = new Error("refuse the last point");
    const events: number[] = [];
    let live = 0, peak = 0, gross = 0, operations = 0;
    const read = (refuse?: number) => {
      events.length = 0;
      peak = gross = operations = 0;
      return AutoMoviePhysicsLooseFollowing.follow(input, {
        reserve(bytes) {
          gross += bytes;
          live += bytes;
          peak = Math.max(peak, live);
          events.push(bytes);
          return () => {
            events.push(-bytes);
            live -= bytes;
            assert.ok(live >= 0);
          };
        },
        debit(resource, count = 1) {
          assert.equal(resource, "operations");
          operations += count;
          if (operations === refuse) throw stop;
        },
      });
    };
    assert.deepEqual(read(), expected);
    const total = operations;
    assert.ok(total > 0);
    assert.deepEqual([gross, peak, live], [424, 424, 0]);
    assert.deepEqual(events, [256, 168, -168, -256]);
    assert.throws(() => read(total), (error) => error === stop);
    assert.deepEqual(events, [256, 168, -168, -256]);
    assert.equal(live, 0);
    assert.deepEqual(read(), expected);
    assert.deepEqual([operations, gross, peak, live], [total, 424, 424, 0]);
  });

  test.each([false, true])("lag total operations include the whole request, moving %s", (moving) => {
    const input = moving
      ? { ...makeProps([[0, 1], [0], [0]]), interval: { start: 0, end: 1 / 60 } }
      : makeProps([[0], [0], [0]]);
    const charges: number[] = [];
    const result = AutoMoviePhysicsLooseFollowing.follow(input, {
      debit(resource, n = 1) {
        assert.equal(resource, "operations");
        charges.push(n);
      },
      reserve: () => () => {},
    });
    assert.ok(result.success);
    assert.deepEqual(result, AutoMoviePhysicsLooseFollowing.follow(input));
    // Two carrier frame reads plus five local-point conversions for standing storage.
    const storage = [2, 1, 1, 1, 1, 1];
    assert.deepEqual(charges, moving ? [1, 1, 4, 1, 4, 1, 4, ...storage] : storage);
  });

  test("observes lag comparisons, subdivisions and contact retries without changing the answer", (): void => {
    checkLagWork(true);
  });

  test("lag contact rejection releases every reservation and replays identical charges", () => {
    checkLagWork(false);
  });

  function across(y: number, stationary: IProps, interval: IProps["interval"]): IProps {
    return {
      ...stationary, interval,
      led: [{
        body: 9, link: 0, material: null,
        solid: { kind: "sphere", id: "ball", material: "stone", radius: 0.1, transform: { position: zero, rotation: { ...zero, w: 1 } } },
        move: { place: curve("place", [[-0.3, 36], [y], [0]]), attitude: curve("attitude", [[0], [0], [0], [1]]) },
      }],
    };
  }

  function checkLagWork(totals: boolean): void {
    const stationary = makeProps([[0], [0], [0]]);
    const interval = { start: 0, end: 1 / 60 };
    const moving = { ...makeProps([[0, 1], [0], [0]]), interval };
    // One carrier frame, its seven values and rates, and seven error rows for five points.
    const errorBytes: number = (18 + 14 + 7 * 5) * 8;
    const stopped = new Error("stop in a clearance probe");
    let live: number = 0;
    let peak: number = 0;
    let stop: boolean = false;
    const charges: number[] = [];
    const events: [string, number][] = [];
    const work: IAutoMovieWorkObserver = {
      debit(resource, count = 1) {
        assert.ok(resource === "operations" || resource === "traversed", `unexpected resource ${resource}`);
        events.push([resource, count]);
        if (resource === "operations") charges.push(count);
        if (stop && live > errorBytes) throw stopped;
      },
      reserve(bytes) {
        live += bytes;
        peak = Math.max(peak, live);
        return () => {
          live -= bytes;
          assert.ok(live >= 0);
        };
      },
    };
    function observe(props: IProps): number {
      charges.length = events.length = peak = 0;
      const actual = AutoMoviePhysicsLooseFollowing.follow(props, work);
      assert.deepEqual(actual, AutoMoviePhysicsLooseFollowing.follow(props));
      assert.equal(live, 0);
      return charges.reduce((sum, value) => sum + value, 0);
    }
    const storage = [2, 1, 1, 1, 1, 1];
    const storageOps: number = storage.reduce((sum, value) => sum + value, 0);
    if (totals) {
      assert.equal(observe(stationary), storageOps);
      assert.equal(peak, errorBytes);
      // One comparison, then a whole step and two half steps, with four free points each, plus standing storage.
      assert.equal(observe(moving), 1 + 3 * (1 + 4) + storageOps);
      assert.deepEqual(charges, [1, 1, 4, 1, 4, 1, 4, ...storage]);
    }
    const clear: number = observe(across(2, stationary, interval));
    const crossing = across(-0.5, stationary, interval);
    const crossed = observe(crossing);
    assert.ok(crossed > clear);
    const prefix = events.slice();
    const firstPeak = peak;
    stop = true;
    assert.throws(() => AutoMoviePhysicsLooseFollowing.follow(crossing, work), (error) => error === stopped);
    assert.equal(live, 0);
    stop = false;
    assert.equal(observe(crossing), crossed);
    assert.deepEqual(events, prefix);
    assert.equal(peak, firstPeak);
    assert.equal(observe(across(2, stationary, interval)), clear);
    assert.ok(firstPeak > errorBytes + 3 * 5 * 8);
    if (totals) assert.equal(observe(stationary), storageOps);
  }

  test.each([3, 5])("lag terminal reads keep the incoming knot and both phases for %i points", (count) => {
    const end = 1 / 60;
    const rest = Float64Array.from(Array.from({ length: count }, (_, k) => [0, -k / (count - 1), 0]).flat());
    const props = makeProps([[0, 1], [0], [0]], { rest });
    const body = props.bodies[0]!;
    const plain = { ...props, interval: { start: 0, end } };
    const expected = AutoMoviePhysicsLooseFollowing.follow(plain);
    assert.ok(expected.success);
    // Position is continuous at the cut. Only the left rate is one.
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, end, 10),
      coefficients: Float64Array.of(0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        end, -4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    };
    const input = { ...plain, bodies: [{ ...body, pieces: { ...body.pieces!, place } }] };
    const integration = [1, 1, count - 1, 1, count - 1, 1, count - 1];
    const storage = [2, ...Array<number>(count).fill(1)];
    const stop = new Error("stop at carrier storage");
    let live = 0;
    function observe(reject: boolean) {
      const charges: number[] = [];
      let peak = 0;
      const answer = AutoMoviePhysicsLooseFollowing.follow(input, {
        debit(resource, n = 1) {
          assert.equal(resource, "operations");
          charges.push(n);
          if (reject && charges.length === integration.length + 1) throw stop;
        },
        reserve(bytes) {
          live += bytes;
          peak = Math.max(peak, live);
          return () => {
            live -= bytes;
            assert.ok(live >= 0);
          };
        },
      });
      assert.equal(live, 0);
      assert.equal(peak, (18 + 14 + 7 * count) * 8);
      assert.deepEqual(answer, expected);
      assert.deepEqual(answer, AutoMoviePhysicsLooseFollowing.follow(input));
      const blocks = answer.value.loose.flat();
      assert.equal(blocks.length, 1);
      assert.equal(blocks[0]!.places.length, 3 * count);
      assert.equal(blocks[0]!.speeds.length, 3 * count);
      assert.deepEqual(charges.slice(0, integration.length), integration);
      assert.deepEqual(charges.slice(integration.length), storage);
      assert.equal(charges.reduce((sum, n) => sum + n, 0), (count === 3 ? 10 : 16) + 2 + count);
      return answer;
    }
    const first = observe(false);
    assert.throws(() => observe(true), (error) => error === stop);
    assert.equal(live, 0);
    assert.deepEqual(observe(false), first);
  });

  test("lag storage accounts for both frame reads, local points and every copied knot on replay", () => {
    const stationary = makeProps([[0], [0], [0]]);
    const interval = { start: 0, end: 1 / 60 };
    const moving = { ...makeProps([[0, 1], [0], [0]]), interval };
    const crossing = across(-0.5, stationary, interval);
    const stopped = new Error("stop at first copied knot");
    let live = 0;
    function trace(input: IProps, reject = -1) {
      const events: [string, number][] = [];
      const answer = AutoMoviePhysicsLooseFollowing.follow(input, {
        debit(resource, count = 1) {
          events.push([resource, count]);
          if (events.length === reject) throw stopped;
        },
        reserve(bytes) {
          live += bytes;
          return () => {
            live -= bytes;
            assert.ok(live >= 0);
          };
        },
      });
      assert.equal(live, 0);
      assert.deepEqual(answer, AutoMoviePhysicsLooseFollowing.follow(input));
      return { events, blocks: answer.value.loose.flat() };
    }
    for (const input of [stationary, moving]) {
      const { events, blocks } = trace(input);
      assert.equal(blocks.length, 1);
      assert.equal(blocks[0]!.places.length, 3 * 5);
      const integration = input === moving ? [1, 1, 4, 1, 4, 1, 4] : [];
      assert.deepEqual(events, [...integration, 2, 1, 1, 1, 1, 1].map((n) => ["operations", n]));
    }
    const first = trace(crossing);
    const copies: [string, number][] = [];
    for (const block of first.blocks) {
      const width = 3 * block.points;
      const knots = block.places.length / width;
      assert.equal(block.speeds.length, knots * width);
      // Read and write both position and velocity at every non-aliased knot.
      if (knots > 1)
        for (let i = 0; i < knots; ++i)
          copies.push(["operations", 1], ["traversed", 2 * 2 * width * Float32Array.BYTES_PER_ELEMENT]);
    }
    assert.ok(copies.length > 0);
    assert.deepEqual(first.events.slice(-copies.length), copies);
    assert.throws(() => trace(crossing, first.events.length - copies.length + 2), (error) => error === stopped);
    assert.equal(live, 0);
    assert.deepEqual(trace(crossing), first);
  });

  test("skips a stationary 5-second span in one step without 60 Hz polling", (): void => {
    const result = AutoMoviePhysicsLooseFollowing.follow(makeProps([[0], [0], [0]]));
    assert.ok(result.success);
    // O(1) stationary skip spans [0, 5] in a single 5-second step instead of 1/60s frames.
    assert.ok(result.value.step >= 4.9, `expected single 5 s stationary jump, got step=${result.value.step}`);
    const tip = result.value.end[0]!.places.slice(-3);
    assert.ok(Math.abs(tip[0]!) < 1e-9 && Math.abs(tip[1]! + 1) < 1e-9 && Math.abs(tip[2]!) < 1e-9);
  });

  test("matches exact closed-form cubic-input critically-damped steady lag", (): void => {
    // u(t) = (j0 / 6) * t^3 with stated lag = 0.5 s (rate = 4 rad/s at tip), zero gravity.
    // Steady lag x(t) - u(t) = -(a(t)) / r^2 + 2 * j0 / r^3 = -(j0 * t) / r^2 + 2 * j0 / r^3.
    const j0: number = 0.24;
    const lag: number = 0.5;
    const rate: number = 2 / lag;
    const result = AutoMoviePhysicsLooseFollowing.follow(
      makeProps([[0, 0, 0, j0 / 6], [0], [0]], { lag }, zero),
    );
    assert.ok(result.success);
    const tipX: number = result.value.end[0]!.places[12]!;
    const u5: number = (j0 / 6) * 125;
    const expectedOffset: number = -(j0 * 5) / (rate * rate) + (2 * j0) / (rate * rate * rate);
    // KeepWays projects onto arc length, slightly shortening x when |offset| is small compared to 1 m.
    assert.ok(
      Math.abs((tipX - u5) - expectedOffset) < 0.015,
      `cubic lag offset ${tipX - u5} vs ${expectedOffset}`,
    );
  });

  // Halving the steps, with each step reading its own seconds, takes 142, 194 and 476 readings.
  test.each([[1e-2, 120], [1e-3, 150], [1e-4, 400]] as const)("a cord on a turning hand is followed to %d m with at most %d readings of the hand", (distance, most): void => {
    const follow = (tolerance: number) => {
      let reads: number = 0;
      const props = makeProps([[0, 0, 0.6, -0.2], [0, 0.3, -0.1], [0, 0, 0.2]], { lag: 0.4 });
      const place = curve("place", [[0, 0, 0.6, -0.2], [0, 0.3, -0.1], [0, 0, 0.2]]);
      const { coefficients } = place;
      const counted: IAutoMovieStagedCurve = Object.defineProperty({ ...place }, "coefficients", { get: () => { ++reads; return coefficients; } });
      const [body] = props.bodies;
      const result = AutoMoviePhysicsLooseFollowing.follow({
        ...props,
        interval: { start: 0, end: 2 },
        tolerance: { distance: tolerance, angle: 0.1, time: 0.0001 },
        bodies: [{ ...body!, pieces: { ...body!.pieces!, interval: { start: 0, end: 2 }, place: counted, attitude: curve("attitude", [[0, 0.3], [0], [0, 0.9, -0.3], [1]]) } }],
      });
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      return { reads, places: result.value.end[0]!.places };
    };
    const [found, exact] = [follow(distance), follow(1e-6)];
    const off: number = Math.max(...found.places.map((value, k) => Math.abs(value - exact.places[k]!)));
    assert.ok(off <= distance, `${off} m off`);
    assert.ok(found.reads <= most, `${found.reads} readings`);
  });

  test.each([1e-2, 1e-3, 1e-4])("a chain below a root that speeds up goes by its law to %d m with its distances, and no step stays open", (distance): void => {
    // Two independent ways to the same law: the followed cord, and one equation for the angle of each link.
    const lag: number = 0.4;
    const rates: readonly number[] = [1, 2, 3, 4].map((k) => (2 / lag) * Math.sqrt(4 / k));
    for (const end of [0.2, 0.7, 2]) {
      const answer = AutoMoviePhysicsLooseFollowing.follow({
        ...makeProps([[0, 0, 3, -1], [0, 0, -1, 0.5], [0]], { lag }, zero),
        interval: { start: 0, end },
        tolerance: { distance, angle: 0.1, time: 0.0001 },
      });
      assert.ok(answer.success, JSON.stringify(!answer.success && answer.errors));
      assert.deepEqual((answer.warnings ?? []).filter(({ reason }) => reason.includes("of the lag")), []);
      const { places } = answer.value.end[0]!;
      const exact = swingChain(rates, 1 / 4, (second) => [6 - 6 * second, -2 + 3 * second], rates.flatMap(() => [0, 0]), 0, end);
      const root: readonly number[] = [end * end * (3 - end), end * end * (end / 2 - 1), 0];
      for (let point: number = 1; point <= 4; ++point) {
        const [off, link]: readonly (readonly number[])[] = [
          [0, 1, 2].map((axis) => places[3 * point + axis]! - root[axis]! - exact.places[3 * point + axis]!),
          [0, 1, 2].map((axis) => places[3 * point + axis]! - places[3 * point - 3 + axis]!),
        ];
        assert.ok(Math.hypot(...off!) <= distance, `point ${point} is ${Math.hypot(...off!)} m off at second ${end}`);
        assert.ok(Math.abs(Math.hypot(...link!) - 1 / 4) <= 1e-9, `link ${point} is ${Math.hypot(...link!)} m long at second ${end}`);
      }
    }
  });

  /** What the steps of a request are told to add up to. */
  function sumOf(answer: ReturnType<typeof AutoMoviePhysicsLooseFollowing.follow>) {
    return (answer.warnings ?? []).filter(({ expected }) => expected.startsWith("steps whose errors"));
  }

  test("what all steps add up to is told where it is not proved to stay within the tolerance, and encloses the error", (): void => {
    const [lag, end]: readonly [number, number] = [0.4, 0.2];
    const rates: readonly number[] = [1, 2, 3, 4].map((k) => (2 / lag) * Math.sqrt(4 / k));
    // No step is proved to stay within a billionth of a metre, so all of them together are not either.
    const answer = AutoMoviePhysicsLooseFollowing.follow({
      ...makeProps([[0, 0, 3, -1], [0, 0, -1, 0.5], [0]], { lag }, zero),
      interval: { start: 0, end },
      tolerance: { distance: 1e-9, angle: 0.1, time: 0.01 },
    });
    const told = sumOf(answer);
    assert.equal(told.length, 1);
    const [{ kind, severity, value }] = told as [typeof told[number]];
    assert.deepEqual([kind, severity], ["undecided", "warning"]);
    assert.ok(Array.isArray(value) && value.length === 3 && value[0] === 0 && value[1] <= end);
    const metres: number = value[2];
    assert.ok(metres > 1e-9 && metres < Infinity);
    const { places } = answer.value!.end[0]!;
    const exact = swingChain(rates, 1 / 4, (second) => [6 - 6 * second, -2 + 3 * second], rates.flatMap(() => [0, 0]), 0, end);
    const root: readonly number[] = [end * end * (3 - end), end * end * (end / 2 - 1), 0];
    for (let point: number = 1; point <= 4; ++point) {
      const off: number = Math.hypot(...[0, 1, 2].map((axis) => places[3 * point + axis]! - root[axis]! - exact.places[3 * point + axis]!));
      assert.ok(off <= metres, `point ${point} is ${off} m off, and ${metres} m are told`);
    }
  });

  test("a cord at rest tells nothing of a sum, and one that a solid pushes tells that nothing bounds it", (): void => {
    assert.deepEqual(sumOf(AutoMoviePhysicsLooseFollowing.follow(makeProps([[0], [0], [0]]))), []);
    // A ball goes through the middle of the hanging cord from second 0.5 on.
    const props = { ...makeProps([[0], [0], [0]]), interval: { start: 0, end: 1.5 } };
    const pushed = AutoMoviePhysicsLooseFollowing.follow({
      ...props,
      led: [{
        body: 9, link: 0, material: null,
        solid: { kind: "sphere", id: "ball", material: "stone", radius: 0.1, transform: { position: zero, rotation: { ...zero, w: 1 } } },
        move: { place: curve("place", [[-0.6, 1], [-0.5], [0]]), attitude: curve("attitude", [[0], [0], [0], [1]]) },
      }],
    });
    const told = sumOf(pushed);
    assert.equal(told.length, 1);
    assert.match(told[0]!.reason, /a solid changes the way of a point/);
    const { value } = told[0]!;
    // The ball reaches the cord with its own radius and half of the cord at second 0.496.
    assert.ok(Array.isArray(value) && value.length === 2 && value[1] > 0.4 && value[1] < 0.6);
  });

  test("a cord that changes its length while it follows keeps the new distances, and its open error is told", (): void => {
    const answer = AutoMoviePhysicsLooseFollowing.follow({
      ...makeProps([[0, 0, 1], [0], [0]], { lag: 0.4 }, zero),
      interval: { start: 0, end: 0.5 },
      changes: [{
        type: "shape", statement: 1, part: { body: 0, link: null, loose: 0 },
        rest: Float64Array.from([0, 1, 2, 3, 4].flatMap((k) => [0, -k / 5, 0])), during: { start: 0.1, end: 0.4 },
      }],
    });
    const open = (answer.warnings ?? []).filter(({ reason }) => reason.includes("of the lag"));
    assert.equal(open.length, 1);
    assert.match(open[0]!.reason, /only estimated/);
    const { places } = answer.value.end[0]!;
    for (let point: number = 1; point <= 4; ++point) {
      const link: number = Math.hypot(...[0, 1, 2].map((axis) => places[3 * point + axis]! - places[3 * point - 3 + axis]!));
      assert.ok(Math.abs(link - 1 / 5) <= 1e-9, `link ${point} is ${link} m long`);
    }
  });

  test("does not skip a multi-piece curve whose endpoints and thirds return to zero", (): void => {
    // Piece 0 ([0, 1]): moves from 0 to 1 and back; Piece 1 ([1, 2]): stays at 0.
    // Even if sampled coarsely at [0, 2], piece knots split at t = 1 and isQuiet returns false.
    const multiPlace: IAutoMovieStagedCurve = {
      kind: "place",
      width: 3,
      times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(
        // piece 0: x(t) = 4 t (1 - t) = 4t - 4t^2, y = 0, z = 0
        0, 4, -4, 0,  0, 0, 0, 0,  0, 0, 0, 0,
        // piece 1: x = 0, y = 0, z = 0
        0, 0, 0, 0,   0, 0, 0, 0,  0, 0, 0, 0,
      ),
    };
    const props = makeProps([[0], [0], [0]]);
    const custom: IProps = {
      ...props,
      interval: { start: 0, end: 2 },
      bodies: [
        {
          ...props.bodies[0]!,
          pieces: {
            ...props.bodies[0]!.pieces,
            interval: { start: 0, end: 2 },
            place: multiPlace,
          },
        },
      ],
    };
    const result = AutoMoviePhysicsLooseFollowing.follow(custom);
    assert.ok(result.success);
    assert.ok(result.value.step < 1.5, `must not skip active multi-piece span in one 2 s jump, got step=${result.value.step}`);
  });
});
