import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { boundDrift } from "./boundDrift";
import { boundPass } from "./boundPass";
import { boundPrincipal } from "./boundPrincipal";
import { driveBall } from "./driveBall";
import { fallFreely } from "./fallFreely";
import { prepareArc } from "./prepareArc";
import { prepareFlightBody } from "./prepareFlightBody";

const [G, MASS, END]: readonly [number, number, number] = [9.81, 2, 0.4];
type Triple = readonly [number, number, number];
type Outside = NonNullable<IFlightCase["outside"]>;

const vector = ([x, y, z]: readonly number[]): IAutoMovieVector3 => ({ x: x!, y: y!, z: z! });
const cross = ([a, b, c]: readonly number[], [x, y, z]: readonly number[]): Triple =>
  [b! * z! - c! * y!, c! * x! - a! * z!, a! * y! - b! * x!];
const prepare = (body: IFlightCase["body"], outside: Outside, change: Partial<IFlightCase>): IFlightCase => ({
  report: createFindingReport("drift"), number: 0, body, mass: MASS, need: () => {}, ball: null, thick: 0.1, equal: false,
  gravity: { x: 0, y: -G, z: 0 }, outside, solids: [], meets: [], links: null, surfaces: () => null,
  distance: 0.0001, angle: 0.001, near: 0.001, close: 0.01, ...change,
});
/** Angle between two attitudes by the chord between their unit quaternions. */
const between = (one: IAutoMovieQuaternion, other: IAutoMovieQuaternion): number => {
  const chord = (side: 1 | -1): number =>
    Math.hypot(one.x - side * other.x, one.y - side * other.y, one.z - side * other.z, one.w - side * other.w);
  return 4 * Math.asin(Math.min(chord(1), chord(-1)) / 2);
};
/** Taylor coefficients of what is at most `size + rate s`, and is turned by `w` radians per second in all. */
const grow = (w: number, size: number, rate: number): Triple => [size, w * size + rate, (w * w * size) / 2 + w * rate];

describe("boundDrift of a body that is no ball about its root", (): void => {
  /** Centre of mass and inertia at the begin and at the end. */
  interface IShape {
    readonly centre: readonly [Triple, Triple];
    readonly inertia: readonly [readonly number[], readonly number[]];
  }
  const EVEN: readonly number[] = [0.02, 0.02, 0.02, 0, 0, 0];
  const FLAT: readonly number[] = [0.01, 0.02, 0.028, 0.001, -0.002, 0.0015];
  const NONE: Triple = [0, 0, 0];

  /**
   * A flight whose true way is known: the attitude is a turn about X inside of one about Z, and the force goes round.
   *
   * The moment that leads to it follows from the law alone, `J (ω' - σ x ω)` about the centre of mass, at the true attitude.
   */
  const known = ({ centre: [near, far], inertia: [first, last] }: IShape, sway: number): {
    readonly body: IFlightCase["body"];
    readonly outside: Outside;
    readonly root: (second: number) => { readonly place: Triple; readonly attitude: IAutoMovieQuaternion };
    readonly begin: Float64Array;
  } => {
    const [outer, inner, round, size]: readonly [number, number, number, number] = [2, 3, 5, 0.6];
    const body = prepareFlightBody({
      shape: near === far && first === last
        ? [{ second: 0, centre: vector(near), inertia: Float64Array.from(first), inner: vector(NONE) }]
        : [
          { second: 0, centre: vector(near), inertia: Float64Array.from(first), inner: vector(NONE) },
          { second: END, centre: vector(far), inertia: Float64Array.from(last), inner: vector(NONE) },
        ],
    });
    const mix = (a: readonly number[], b: readonly number[], second: number): readonly number[] =>
      a.map((one, k) => one + ((b[k]! - one) * second) / END);
    const attitude = (second: number): IAutoMovieQuaternion =>
      AutoMovieGeometryQuaternion.multiply(
        { x: 0, y: 0, z: Math.sin((outer * second) / 2), w: Math.cos((outer * second) / 2) },
        { x: Math.sin((inner * second) / 2), y: 0, z: 0, w: Math.cos((inner * second) / 2) },
      );
    const turn = (second: number, one: readonly number[]): Triple => {
      const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(attitude(second), vector(one));
      return [x, y, z];
    };
    const force = (second: number): Triple => [size * Math.cos(round * second), size * Math.sin(round * second), 0];
    const wrench = (second: number, out: Float64Array): void => {
      // The inner turning goes round with the outer one, and the sway takes its part of that.
      const rate: number = (outer - sway) * inner;
      const gains: Triple = [-rate * Math.sin(outer * second), rate * Math.cos(outer * second), 0];
      // The inertia is known in the axes of the body.
      const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(attitude(second)), vector(gains));
      const [xx, yy, zz, yz, zx, xy]: readonly number[] = mix(first, last, second);
      const about: Triple = turn(second, [
        xx! * x + xy! * y + zx! * z, xy! * x + yy! * y + yz! * z, zx! * x + yz! * y + zz! * z,
      ]);
      const acts: Triple = force(second);
      const lever: Triple = cross(turn(second, mix(near, far, second)), acts);
      out.set([...acts, ...about.map((one, axis) => one + lever[axis]!)]);
    };
    const [stout, swells]: readonly [number, number] = [
      Math.max(nineOf(first), nineOf(last)), nineOf(last.map((one, k) => one - first[k]!)) / END,
    ];
    const [long, slides]: readonly [number, number] = [
      Math.max(Math.hypot(...near), Math.hypot(...far)), Math.hypot(...far.map((one, k) => one - near[k]!)) / END,
    ];
    const none = { force: 0, moment: 0 };
    const outside: Outside = {
      jumps: [], pushes: [], limits: [], even: false, release: () => outside,
      read: (second, _state, out): void => wrench(second, out),
      varies: { knots: [], read: () => ({ ...none, driving: none }) },
      changes: {
        knots: [],
        read: () => {
          const about: Triple = grow(3 * outer + 2 * inner, stout, swells);
          const lever: Triple = grow(outer + inner + round, long, slides);
          return {
            force: { terms: grow(round, size, 0), rest: 0 },
            moment: { terms: about.map((one, k) => one * Math.abs(outer - sway) * inner + lever[k]! * size), rest: 0 },
          };
        },
      },
    };
    return {
      body, outside, begin: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 2, 0, inner, 0, outer),
      root: (second) => {
        const [x, y]: readonly [number, number] = [
          second + (size / (MASS * round * round)) * (1 - Math.cos(round * second)),
          2 * second - (G * second * second) / 2 + (size / (MASS * round * round)) * (round * second - Math.sin(round * second)),
        ];
        const [a, b, c]: Triple = turn(second, mix(near, far, second));
        return { place: [x - a, y - b, -c], attitude: attitude(second) };
      },
    };
  };
  /** Root of the sum of the squares of all nine numbers. */
  const nineOf = ([xx, yy, zz, yz, zx, xy]: readonly number[]): number =>
    Math.hypot(xx!, yy!, zz!, yz!, yz!, zx!, zx!, xy!, xy!);

  const still = (centre: Triple, inertia: readonly number[]): IShape => ({ centre: [centre, centre], inertia: [inertia, inertia] });
  test("a chord across the target must clear the witness plus drift at its interior minimum", (): void => {
    const { body } = known(still(NONE, EVEN), 0);
    const state = Float64Array.of(-2, 0, 0, 0, 0, 0, 1, 3, 0, 0, 0, 0, 0);
    const way = prepareArc({ state, start: 0, end: 1, pull: NONE, twist: NONE });
    const span = { way, from: 0, to: 1, apart: { place: 0.0001, speed: 0, turn: 0, turning: 0 } };
    // At 2/3 s the gap is exactly y. The competing witness at 2 s misses by 2 mm.
    for (const y of [0, 0.002, 0.0026, 0.00261]) {
      const coefficients = new Float64Array(12);
      coefficients[4] = y;
      assert.equal(boundPass(span, body, {
        kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients,
      }, 2, 0.001, 0.001, 0.002), y > 0.0026);
    }
  });

  test("a curved pass separates only after shortening the chord", () => {
    const { body } = known(still(NONE, EVEN), 0);
    const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const way = prepareArc({ state, start: 0, end: 1, pull: NONE, twist: NONE });
    const span = { way, from: 0, to: 1, apart: { place: 0.0001, speed: 0, turn: 0, turning: 0 } };
    // x = t - 0.5 and y = gap - (t - 0.5)². The chord passes below the target.
    for (const gap of [0, 0.001, 0.0012]) {
      const coefficients = Float64Array.of(-0.5, 1, 0, 0, gap - 0.25, 1, -1, 0, 0, 0, 0, 0);
      assert.equal(boundPass(span, body, {
        kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients,
      }, 2, 0.001, 0.001), gap > 0.0011);
    }
  });

  test("a first pass at a target knot allows for cancellation in the left piece", (): void => {
    const { body } = known(still(NONE, EVEN), 0);
    const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const way = prepareArc({ state, start: 0, end: 1, pull: NONE, twist: NONE });
    const span = { way, from: 0, to: 1, apart: { place: 0, speed: 0, turn: 0, turning: 0 } };
    // At t = 1 the left polynomial is exactly d. For large a, evaluating -a + d loses the metre.
    const reaches = (a: number, d: number): boolean => {
      const coefficients = new Float64Array(24);
      coefficients.set([a, -a, d, 0]);
      return boundPass(span, body, {
        kind: "place", width: 3, times: Float64Array.of(0, 1, 2), coefficients,
      }, 1, 0.1, 0.01);
    };
    assert.equal(reaches(1, 0), true);
    assert.equal(reaches(2 ** 54, 1), false);
  });

  const cases: readonly (readonly [string, IShape, number])[] = [
    ["a moment on unequal inertias", still(NONE, FLAT), 0],
    ["a centre of mass beside the root", still([0.1, -0.05, 0.02], EVEN), 0],
    ["a shape that changes", { centre: [[0.1, 0, 0], [0.04, 0.05, -0.03]], inertia: [FLAT, [0.015, 0.016, 0.02, 0, 0.001, 0]] }, 0],
    ["an axis that is itself turned", still(NONE, EVEN), 1.5],
    ["all of these together", { centre: [[0.1, 0, 0], [0.04, 0.05, -0.03]], inertia: [FLAT, [0.015, 0.016, 0.02, 0, 0.001, 0]] }, 1.5],
  ];

  test.each(cases)("%s keeps the true flight within the bound, which falls with the square of the step", (_name, shape, sway) => {
    const { body, outside, root, begin } = known(shape, sway);
    const bounds: number[] = [];
    for (const fineness of [1, 1 / 4]) {
      const given: IFlightCase = prepare(body, outside, { fineness, sway: [0, 0, sway] });
      const ways: readonly IFlightWay[] = fallFreely(given, begin, 0, END);
      const bound: number = boundDrift(given, ways);
      const own: Float64Array = new Float64Array(13);
      const mass: Float64Array = new Float64Array(15);
      for (const way of ways)
        for (const share of [1 / 4, 1 / 2, 3 / 4, 1]) {
          // Within a step the flight is as near as at its end.
          const second: number = way.start + share * (way.end - way.start);
          way.read(second, own, "left");
          body.read(second, mass);
          const flown: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({ x: own[3]!, y: own[4]!, z: own[5]!, w: own[6]! });
          const lever: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(flown, vector([mass[0]!, mass[1]!, mass[2]!]));
          const { place: [x, y, z], attitude } = root(second);
          const missed: number = Math.hypot(own[0]! - lever.x - x, own[1]! - lever.y - y, own[2]! - lever.z - z);
          const turned: number = between(flown, attitude);
          assert.ok(missed <= bound * given.distance, `${missed} m at ${second} s is beyond ${bound * given.distance}`);
          assert.ok(turned <= bound * given.angle, `${turned} at ${second} s is beyond ${bound * given.angle}`);
        }
      bounds.push(bound);
    }
    assert.ok(bounds[0]! < Infinity);
    assert.ok(bounds[1]! < bounds[0]! / 8, `${bounds}`);
  });

  test.each([1, 10])("a brake of the turning of %f per second on unequal inertias is bounded as a loss", (rate) => {
    const [thick, begin]: readonly [number, number] = [0.02, 4];
    const damping: number = rate * thick;
    const body = prepareFlightBody({ shape: [{ second: 0, centre: vector(NONE), inertia: Float64Array.of(0.01, 0.015, thick, 0, 0, 0), inner: vector(NONE) }] });
    const outside: Outside = {
      jumps: [], pushes: [], limits: [], even: false, release: () => outside,
      read: (_second, state, out): void => out.set([0, 0, 0, -damping * state[10]!, -damping * state[11]!, -damping * state[12]!]),
      varies: { knots: [], read: (_from, _to, _state, _pace, { turning }) => ({ force: 0, moment: damping * turning, driving: { force: 0, moment: 0 } }) },
      changes: {
        knots: [],
        // The turning of an arc changes evenly, and half of its rate is within the second number of the turn.
        read: (_from, _to, _begin, _end, { turn: [first, second] }) => ({
          force: { terms: [0, 0, 0], rest: 0 }, moment: { terms: [damping * first!, 2 * damping * second!, 0], rest: 0 },
        }),
      },
    };
    const given: IFlightCase = prepare(body, outside, {});
    const ways: readonly IFlightWay[] = fallFreely(given, Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, begin), 0, END);
    const own: Float64Array = new Float64Array(13);
    ways[ways.length - 1]!.read(END, own);
    const turned: number = Math.abs(2 * Math.atan2(own[5]!, own[6]!) - (begin / rate) * (1 - Math.exp(-rate * END)));
    const bound: number = boundDrift(given, ways);
    assert.ok(turned <= bound * given.angle, `${turned} is beyond ${bound * given.angle}`);
    // About the thinnest axis the same difference of a moment that is no loss could grow by exp(8) at the higher rate.
    assert.ok(bound * given.angle < 1, `${bound}`);
  });

  test("a push beside the centre of mass differs by the lever that a turn moves", (): void => {
    const none = { force: 0, moment: 0 };
    const drifting = (size: number): number => {
      const outside: Outside = {
        jumps: [0.1], limits: [], even: false, release: () => outside,
        pushes: [{ second: 0.1, statement: 1, read: (_state, out): void => out.set([0, size, 0, 0, 0, 0]), varies: () => none }],
        // A moment whose steps leave a small error of the turning.
        read: (second, _state, out): void => out.set([0, 0, 0, 0, 0, 0.1 * Math.sin(20 * second)]),
        varies: { knots: [], read: () => ({ ...none, driving: none }) },
        changes: { knots: [], read: () => ({ force: { terms: [0, 0, 0], rest: 0 }, moment: { terms: grow(20, 0.1, 0), rest: 0 } }) },
      };
      const body = prepareFlightBody({ shape: [{ second: 0, centre: vector([0.1, 0, 0]), inertia: Float64Array.from(EVEN), inner: vector(NONE) }] });
      const given: IFlightCase = prepare(body, outside, {});
      return boundDrift(given, fallFreely(given, Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0), 0, 0.2));
    };
    const [light, heavy]: readonly [number, number] = [drifting(0), drifting(5)];
    assert.ok(light > 0 && light < heavy && heavy < Infinity, `${light} ${heavy}`);
  });

  test("a force reversing between readings bounds its arm and pure moment", (): void => {
    const zero = vector([0, 0, 0]), end = 0.004;
    const body = prepareFlightBody({ shape: [
      { second: 0, centre: zero, inertia: Float64Array.of(1, 1, 1, 0, 0, 0), inner: zero },
    ] });
    const result = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [{ mass: MASS, centre: zero, solids: [], flow: null, moves: null }] },
      interval: { start: 0, end }, gravity: zero, tolerance: 0.001,
      laws: [{
        statement: 4, type: "force", during: { start: 0, end }, size: null,
        at: { type: "link", body: 0, link: 0, at: { position: vector([0, 1, 0]), rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        in: { type: "told", read: (t, out) => {
          const s = t >= end / 4 && t < 3 * end / 4 ? -1 : 1;
          out.set([0, 0, 0, s, 0, 0, 0, 1, 0, 0, 0, s, 0, 0, 0, 0, 0, 0]);
        } },
        force: vector([2, 0, 0]), moment: vector([0, 0, -1]),
      }],
    });
    assert.ok(result.success);
    const outside = result.value;
    assert.equal(outside.changes, undefined);
    assert.equal(outside.varies, undefined);
    const given = prepare(body, outside, { gravity: zero });
    const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0);
    const ways = fallFreely(given, state, 0, end);
    assert.equal(ways.length, 1);
    const drive = driveBall(given, 1, outside, ways[0]!, 0, end);
    assert.ok(drive && drive.pulling.rest >= 1 && drive.twisting.rest >= 3);
    const reversal = drive.vary({ place: 1e-8, speed: 0, turn: 0, turning: 0 });
    assert.ok(reversal.pull >= 2 && reversal.twist >= 6);
    const bound = boundDrift(given, ways);
    assert.ok(bound > 0 && bound < 1, String(bound));
    ways[0]!.read(end, state);
    // Both acceleration and its first moment cancel by symmetry. The
    // torque of the rotating arm differs from its initial value by at
    // most (3t²/2)² since 1 - cos(a) <= a²/2.
    assert.ok(Math.abs(state[0]! - end) > 1e-6);
    assert.ok(Math.abs(state[0]! - end) <= bound * given.distance);
    assert.ok(Math.abs(2 * Math.atan2(state[5]!, state[6]!)) + 9 * end ** 6 / 8 <= bound * given.angle);
  });

  test.each([0, 1e-12])("a point source fixed to its own link at %s survives common motion", (offset) => {
    const zero = vector(NONE), end = 0.01;
    const body = prepareFlightBody({ shape: [
      { second: 0, centre: zero, inertia: Float64Array.of(1, 1, 1, 0, 0, 0), inner: zero },
    ] });
    const result = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [{ mass: MASS, centre: zero, flow: null, moves: null, solids: [] }] },
      interval: { start: 0, end }, gravity: zero, tolerance: 0.001,
      laws: [{
        statement: 3, type: "field", on: [0], during: { start: 0, end }, size: null, even: null, central: 1e-24,
        in: { type: "link", body: 0, link: 0, at: { position: vector([offset, 0, 0]), rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      }],
    });
    assert.ok(result.success);
    const given = prepare(body, result.value, { gravity: zero });
    const state = Float64Array.of(1e6, 0, 0, 0, 0, 0, 1, 0, 2, 0, 0, 0, 0);
    const force = new Float64Array(6);
    result.value.read(0, state, force);
    const acceleration = offset ? 1 : 0;
    assert.ok(Math.abs(force[0]! - MASS * acceleration) <= 1e-14);
    state[5] = state[6] = Math.SQRT1_2;
    result.value.read(0, state, force);
    assert.ok(Math.hypot(force[0]!, force[1]! - MASS * acceleration, force[2]!) <= 1e-14);
    state[5] = 0;
    state[6] = 1;
    state[0] = 0;
    const ways = fallFreely(given, state, 0, end);
    const bound = boundDrift(given, ways);
    assert.ok(bound >= 0 && bound < 1, String(bound));
    ways[ways.length - 1]!.read(end, state);
    assert.ok(Math.abs(state[0]! - acceleration * end * end / 2) <= bound * given.distance);
  });

  test("an impulse without an axis rate can reverse at a bounded lever", (): void => {
    const zero = vector(NONE), hit = 0.01, end = 0.02;
    const body = prepareFlightBody({ shape: [
      { second: 0, centre: zero, inertia: Float64Array.of(1, 1, 1, 0, 0, 0), inner: zero },
    ] });
    const result = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [{ mass: MASS, centre: zero, flow: null, moves: null, solids: [] }] },
      interval: { start: 0, end }, gravity: zero, tolerance: 0.001,
      laws: [{
        statement: 3, type: "impulse", during: { start: hit, end: hit }, size: null,
        at: { type: "link", body: 0, link: 0, at: { position: vector([0, 0.5, 0]), rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        in: { type: "told", read: (_, out) => out.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]) },
        impulse: vector([0.002, 0, 0]), moment: null,
      }],
    });
    assert.ok(result.success);
    const given = prepare(body, result.value, { gravity: zero });
    const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const pulse = result.value.pushes[0]!;
    assert.equal(pulse.varies, undefined);
    const by = pulse.enclosure!(state, { place: 0, turn: 0, speed: 0, turning: 0 });
    assert.ok(by.force >= 0.004 && by.moment >= 0.002);
    const ways = fallFreely(given, state, 0, end);
    const bound = boundDrift(given, ways);
    assert.ok(bound < 1 && bound * given.distance >= 0.004 * (end - hit) / MASS);
    const { enclosure: _bound, ...unknown } = pulse;
    assert.equal(boundDrift({ ...given, outside: { ...result.value, pushes: [unknown] } }, ways), Infinity);
  });

  test.each(["force", "impulse"] as const)("a pure couple needs no lever for a %s", (type) => {
    const zero = vector(NONE), start = 0.005, end = 0.01;
    const body = prepareFlightBody({ shape: [
      { second: 0, centre: zero, inertia: Float64Array.of(1, 1, 1, 0, 0, 0), inner: zero },
    ] });
    const transform = { position: zero, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const link: AutoMoviePhysicsInfluencePreparing.IFrame = { type: "link", body: 0, link: 0, at: transform };
    const at: AutoMoviePhysicsInfluencePreparing.IFrameMade = {
      type: "made", rule: { type: "mass" }, at: transform,
      members: [{ weight: 1, frame: link }, { weight: 1, frame: {
        type: "told", read: (t, out) => out.set([t < start ? 20 : -20, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]),
      } }],
    };
    for (const load of [0, 0.001]) {
      const law = { statement: 3, at, in: link, size: null, moment: vector([0, 0, 0.02]) };
      const result = AutoMoviePhysicsInfluencePreparing.prepare({
        body: { body: 0, links: [{ mass: MASS, centre: zero, flow: null, moves: null, solids: [] }] },
        interval: { start: 0, end }, gravity: zero, tolerance: 0.001,
        laws: [type === "force"
          ? { ...law, type, force: vector([0, load, 0]), during: { start: 0, end } }
          : { ...law, type, impulse: vector([0, load, 0]), during: { start, end: start } }],
      });
      assert.ok(result.success);
      const given = prepare(body, result.value, { gravity: zero });
      const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
      const ways = fallFreely(given, state, 0, end);
      const bound = boundDrift(given, ways);
      if (load) {
        assert.equal(bound, Infinity);
        continue;
      }
      // Half the moment goes to the link, the other half to the told frame.
      const spin = type === "force" ? 0.01 * end : 0.01;
      ways[ways.length - 1]!.read(end, state);
      assert.ok(Math.abs(state[12]! - spin) <= 1e-14);
      assert.equal(state[0], 0);
      assert.equal(state[1], 0);
      assert.ok(bound > 0 && bound < 1, String(bound));
      assert.ok(Math.abs(2 * Math.atan2(state[5]!, state[6]!) - spin * end / 2) <= bound * given.angle);
    }
  });

  test("an unknown field centre has a peak pull only on a link of positive volume", (): void => {
    const zero = vector([0, 0, 0]), end = 0.002;
    const body = prepareFlightBody({ shape: [
      { second: 0, centre: zero, inertia: Float64Array.of(1, 1, 1, 0, 0, 0), inner: zero },
    ] });
    for (const volume of [true, false]) {
      const result = AutoMoviePhysicsInfluencePreparing.prepare({
        body: { body: 0, links: [{ mass: MASS, centre: zero, flow: null, moves: null, solids: volume ? [{
          kind: "sphere", id: "ball", material: "stone", radius: 0.5,
          transform: { position: zero, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        }] : [] }] },
        interval: { start: 0, end }, gravity: zero, tolerance: 0.001,
        laws: [{
          statement: 3, type: "field", on: [0], during: { start: 0, end }, size: null, even: null, central: 0.25,
          in: { type: "told", read: (t, out) => {
            const x = t >= end / 4 && t < 3 * end / 4 ? -0.5 : 0.5;
            out.set([x, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]);
          } },
        }],
      });
      assert.ok(result.success);
      const given = prepare(body, result.value, { gravity: zero });
      const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
      const ways = fallFreely(given, state, 0, end);
      const bound = boundDrift(given, ways);
      const drive = driveBall(given, 1, given.outside, ways[0]!, 0, end);
      if (!volume) {
        assert.equal(drive, null);
        assert.equal(bound, Infinity);
        continue;
      }
      assert.ok(drive && drive.pulling.rest >= 1 && drive.pulling.rest < 1.001);
      assert.ok(bound > 0 && bound < 1);
      ways[ways.length - 1]!.read(end, state);
      // The sign pulses cancel at the origin. The field slope is at most
      // 2c/R³ = 4, and the displacement never exceeds t²/2.
      assert.ok(Math.abs(state[0]!) + end ** 4 / 6 <= bound * given.distance);
    }
  });

  test("a told frame leaves the free and contact bounds intact outside its active time", (): void => {
    const zero = vector([0, 0, 0]), gravity = vector([0, -G, 0]);
    const body = prepareFlightBody({ shape: [
      { second: 0, centre: zero, inertia: Float64Array.of(1, 1, 1, 0, 0, 0), inner: zero },
    ] });
    const result = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [{ mass: MASS, centre: zero, solids: [], flow: null, moves: null }] },
      interval: { start: 0, end: END }, gravity, tolerance: 0.001,
      laws: [{
        statement: 4, type: "field", during: { start: 0.1, end: 0.2 }, size: null, on: [0],
        in: { type: "told", read: (_, out) => out.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]) },
        even: vector([1, 0, 0]), central: 0,
      }],
    });
    assert.ok(result.success);
    const given = prepare(body, result.value, {});
    const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0);
    for (const [from, to, known] of [[0, 0.1, true], [0.1, 0.2, false], [0.2, END, true], [0, END, false]] as const) {
      const ways = fallFreely(given, state, from, to);
      const bound = boundDrift(given, ways);
      const arc = prepareArc({ state, start: from, end: to, pull: [0, -G, 0], twist: [0, 0, 0] });
      const drive = driveBall(given, 1, result.value, arc, from, to);
      if (known) {
        assert.ok(bound >= 0 && bound < 1);
        assert.ok(drive);
        assert.deepEqual(drive.pulls, [[0, -G, 0], [0, -G, 0]]);
        const at = new Float64Array(13);
        ways[ways.length - 1]!.read(to, at);
        assert.ok(Math.hypot(at[0]! - (to - from), at[1]! + G * (to - from) ** 2 / 2) <= bound * given.distance);
      } else {
        assert.equal(bound, Infinity);
        assert.equal(drive, null);
      }
    }
  });

  test("nothing is proved of a shape that moves without a bound", (): void => {
    const { body, outside, begin } = known(cases[2]![1], 0);
    const { boundRates: _boundRates, ...unknown } = body;
    const given: IFlightCase = prepare(unknown, outside, {});
    assert.equal(boundDrift(given, fallFreely(given, begin, 0, END)), Infinity);
  });
});

describe("boundPrincipal", (): void => {
  test("all principal inertias lie closely within both bounds", (): void => {
    // Turned by 0.7 radians about Z the inertias 1, 2 and 5 have these sums.
    const [cosine, sine]: readonly [number, number] = [Math.cos(0.7), Math.sin(0.7)];
    const turned: readonly number[] = [cosine * cosine + 2 * sine * sine, sine * sine + 2 * cosine * cosine, 5, 0, 0, -cosine * sine];
    for (const inertia of [[1, 2, 5, 0, 0, 0], turned]) {
      const { least, most } = boundPrincipal(inertia);
      assert.ok(least <= 1 + 1e-15 && least > 1 - 1e-12, `${least}`);
      assert.ok(most >= 5 && most < 5 + 1e-12, `${most}`);
    }
  });
});
