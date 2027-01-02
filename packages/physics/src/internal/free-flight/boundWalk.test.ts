import type { IAutoMovieRigSolid, IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightCase } from "./IFlightCase";
import type { IFlown } from "./IFlown";
import { boundCrossing } from "./boundCrossing";
import { boundReflections } from "./boundReflections";
import { boundTilt } from "./boundTilt";
import { boundWalk } from "./boundWalk";
import { clearsWindow } from "./clearsWindow";
import { joinRelease } from "./joinRelease";
import { keepSteps } from "./keepSteps";
import { prepareFlightCase } from "./prepareFlightCase";
import { walkFlight } from "./walkFlight";

/** Weight, radius and share of the inertia of a ball of 1 kg. */
const [G, RADIUS, SHARE]: readonly [number, number, number] = [9.81, 0.1, 0.4];
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };
type Pair = readonly [number, number];

const curve = (
  kind: "place" | "attitude",
  from: readonly number[],
  rate: readonly number[] = [],
  bend: readonly number[] = [],
): IAutoMovieStagedCurve => ({
  kind, width: from.length as 3 | 4, times: Float64Array.of(0, 10),
  coefficients: Float64Array.from(from.flatMap((value, k) => [value, rate[k] ?? 0, bend[k] ?? 0, 0])),
});
/** A drag of `k` kg/s, whose bounds follow from the speeds alone. */
const dragOf = (k: number): NonNullable<IFlightCase["outside"]> => {
  const reader: NonNullable<IFlightCase["outside"]> = {
    jumps: [], pushes: [], limits: [], even: false, release: () => reader,
    read: (_second, state, out): void => out.set([-k * state[7]!, -k * state[8]!, -k * state[9]!, 0, 0, 0]),
    changes: {
      knots: [],
      read: (_from, _to, _begin, _end, { place: [first, second, third] }) => ({
        force: { terms: [k * first!, 2 * k * second!, 3 * k * third!], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }),
    },
    varies: { knots: [], read: (_from, _to, _state, _pace, { speed }) => ({ force: k * speed, moment: 0, driving: { force: 0, moment: 0 } }) },
  };
  return reader;
};

/** What the ball meets, with its nearest point to a place in the plane of the flight. */
interface IGround {
  readonly solid: IAutoMovieRigSolid;
  readonly nearest: (place: Pair) => Pair;
}
/** A box whose top lies at a height of 0. */
const plate = (wide: number, deep: number): IGround => ({
  solid: {
    kind: "box", id: "plate", material: "stone", halfExtents: { x: wide, y: deep / 2, z: wide },
    transform: { position: { x: 0, y: -deep / 2, z: 0 }, rotation: STILL },
  },
  nearest: ([x, y]) => [Math.max(-wide, Math.min(wide, x)), Math.max(-deep, Math.min(0, y))],
});
const DOME: IGround = {
  solid: { kind: "sphere", id: "dome", material: "stone", radius: 0.5, transform: { position: ZERO, rotation: STILL } },
  nearest: ([x, y]) => [(0.5 * x) / Math.hypot(x, y), (0.5 * y) / Math.hypot(x, y)],
};

/** A ground that rises from rest with an even change of its speed, while its attitude is `(0, 0, swings t, 1)` without its length. */
interface ISwing {
  readonly rises: number;
  readonly swings: number;
}

interface IScene {
  readonly ground: IGround;
  readonly swing?: ISwing;
  readonly place: Pair;
  readonly speed: Pair;
  readonly drag: number;
  readonly end: number;
  /** Newtons by which the solid slows a ball that goes through it. Absent, the ball bounces. */
  readonly resists?: number;
  readonly friction?: number;
  readonly restitution?: number;
}

/** Place, speed, angle and turning in the plane. */
interface IMotion {
  readonly place: Pair;
  readonly speed: Pair;
  readonly angle: number;
  readonly turning: number;
}

const PARTS: number = 8;

/**
 * Follow the ball by its laws alone, at each eighth of the time.
 *
 * It shares nothing with the walk: the fourth order rule of Runge and Kutta takes 16,000 steps, each touch is found by halving, and
 * the impulse follows from restitution and dry friction at one point. A ball that closes with no more than two of its steps give it
 * lies, and takes the impulse of each step whole.
 */
const follow = (scene: IScene): readonly IMotion[] => {
  const { ground, swing = { rises: 0, swings: 0 }, place, speed, drag, end, resists, friction = 0, restitution = 0 } = scene;
  const steps: number = 2_000;
  const h: number = end / (PARTS * steps);
  let own: IMotion = { place, speed, angle: 0, turning: 0 };
  let now: number = 0;
  /** The gap and the normal in the frame of the ground, with the speed and the turning of the ground under the centre. */
  const read = ([x, y]: Pair, second: number): { readonly gap: number; readonly normal: Pair; readonly goes: Pair; readonly turns: number } => {
    const { rises, swings } = swing;
    const angle: number = 2 * Math.atan(swings * second);
    const turns: number = (2 * swings) / (1 + (swings * second) ** 2);
    const [c, s]: Pair = [Math.cos(angle), Math.sin(angle)];
    const height: number = y - (rises * second * second) / 2;
    const at: Pair = [c * x + s * height, c * height - s * x];
    const [a, b]: Pair = ground.nearest(at);
    const away: number = Math.hypot(at[0] - a, at[1] - b);
    const [p, q]: Pair = away > 0 ? [(at[0] - a) / away, (at[1] - b) / away] : [0, 1];
    return { gap: away - RADIUS, normal: [c * p - s * q, s * p + c * q], goes: [-turns * height, rises * second + turns * x], turns };
  };
  let inside: boolean = resists !== undefined && read(place, 0).gap < 0;
  let isHeld: boolean = false;
  const rate = ([u, v]: Pair): Pair => {
    const size: number = Math.hypot(u, v);
    const slows: number = inside && size > 0 ? resists! / size : 0;
    return [-(drag + slows) * u, -G - (drag + slows) * v];
  };
  const add = ([a, b]: Pair, [c, d]: Pair, by: number): Pair => [a + by * c, b + by * d];
  const step = ({ place: at, speed: goes, angle, turning }: IMotion, seconds: number): IMotion => {
    const first: Pair = rate(goes);
    const second: Pair = add(goes, first, seconds / 2);
    const third: Pair = add(goes, rate(second), seconds / 2);
    const fourth: Pair = add(goes, rate(third), seconds);
    const mean = (a: Pair, b: Pair, c: Pair, d: Pair): Pair =>
      [(a[0] + 2 * b[0] + 2 * c[0] + d[0]) / 6, (a[1] + 2 * b[1] + 2 * c[1] + d[1]) / 6];
    return {
      place: add(at, mean(goes, second, third, fourth), seconds),
      speed: add(goes, mean(first, rate(second), rate(third), rate(fourth)), seconds),
      angle: angle + turning * seconds, turning,
    };
  };
  const closes = ({ place: at, speed: [u, v] }: IMotion, second: number): number => {
    const { normal: [a, b], goes: [c, d] } = read(at, second);
    return -((u - c) * a + (v - d) * b);
  };
  const bounce = (one: IMotion, second: number, share: number): IMotion => {
    const { place: at, speed: goes, angle, turning } = one;
    const { normal: [a, b], goes: [c, d], turns } = read(at, second);
    const lifted: number = (1 + share) * closes(one, second);
    // Along (b, -a) the lowest point goes with the speed of the centre and with the turning.
    const slip: number = (goes[0] - c) * b - (goes[1] - d) * a + RADIUS * (turning - turns);
    const push: number = -Math.sign(slip) * Math.min(friction * lifted, Math.abs(slip) / (1 + 1 / SHARE));
    return {
      place: at, speed: [goes[0] + lifted * a + push * b, goes[1] + lifted * b - push * a],
      angle, turning: turning + push / (SHARE * RADIUS),
    };
  };
  const out: IMotion[] = [];
  for (let part: number = 0; part < PARTS; ++part) {
    for (let k: number = 0; k < steps; ++k) {
      let left: number = h;
      while (left > 0 && !isHeld) {
        const next: IMotion = step(own, left);
        const isOver = (one: IMotion, second: number): boolean => {
          const { gap } = read(one.place, second);
          return inside ? gap > 0 && closes(one, second) < 0 : gap < 0 && closes(one, second) > 0;
        };
        if (!isOver(next, now + left)) {
          [own, now, left] = [next, now + left, 0];
          // What is left of the speed is less than one step takes.
          if (inside && Math.hypot(...own.speed) <= resists! * h) [own, isHeld] = [{ ...own, speed: [0, 0] }, true];
          continue;
        }
        if (resists === undefined && closes(next, now + left) <= 2 * G * h) {
          const { gap, normal: [a, b] } = read(next.place, now + left);
          now += left;
          own = bounce({ ...next, place: add(next.place, [a, b], -gap) }, now, 0);
          break;
        }
        let [low, high]: [number, number] = [0, left];
        for (let round: number = 0; round < 60; ++round) {
          const middle: number = (low + high) / 2;
          if (isOver(step(own, middle), now + middle)) high = middle;
          else low = middle;
        }
        [own, now, left] = [step(own, high), now + high, left - high];
        if (resists === undefined) own = bounce(own, now, restitution);
        else inside = !inside;
      }
    }
    out.push(own);
  }
  return out;
};

const prepare = (
  { ground, swing, drag, end, resists, friction = 0, restitution = 0 }: IScene,
  fineness: number,
  distance: number = 0.001,
  change: Partial<AutoMoviePhysicsFlight.ISolid> = {},
  solid?: IAutoMovieRigSolid,
  more: readonly AutoMoviePhysicsFlight.ISolid[] = [],
): IFlightCase => {
  const inertia: number = SHARE * RADIUS * RADIUS;
  const given: IFlightCase = prepareFlightCase(createFindingReport("walk"), {
    body: {
      body: 0, mass: 1,
      solids: [solid ?? { kind: "sphere", id: "ball", material: "rubber", radius: RADIUS, transform: { position: ZERO, rotation: STILL } }],
      shape: [{ second: 0, centre: ZERO, inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0), inner: ZERO }],
    },
    gravity: { x: 0, y: -G, z: 0 }, outside: drag > 0 ? dragOf(drag) : null, tolerance: { distance, angle: 1, time: 0.001 },
    solids: [{
      body: 1, link: 0, keeps: true, rolling: 0, resists: resists ?? null, solid: ground.solid,
      response: resists === undefined ? { friction, restitution, stated: true, compliance: null } : null,
      place: curve("place", [0, 0, 0], [], [0, (swing?.rises ?? 0) / 2, 0]),
      attitude: curve("attitude", [0, 0, 0, 1], [0, 0, swing?.swings ?? 0, 0]), ...change,
    }, ...more],
  }, 0, end);
  return { ...given, fineness };
};
const walk = (given: IFlightCase, { place: [x, y], speed: [u, v], end }: IScene): IFlown =>
  walkFlight(given, Float64Array.of(x, y, 0, 0, 0, 0, 1, u, v, 0, 0, 0, 0), 0, end);

/** How far an angle is from whole turns. */
const beside = (angle: number): number => Math.abs(angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI)));

/** Check each eighth of the time against the laws, and give the bound of the walk. */
const check = (scene: IScene, fineness: number, truth: readonly IMotion[], distance?: number): number => {
  const given: IFlightCase = prepare(scene, fineness, distance);
  const flown: IFlown = walk(given, scene);
  const bound: number = boundWalk(given, flown);
  assert.equal(flown.stopped, null);
  const own: Float64Array = new Float64Array(13);
  for (const [part, { place: [x, y], angle }] of truth.entries()) {
    const second: number = (scene.end * (part + 1)) / PARTS;
    flown.ways.find(({ end }) => end >= second * (1 - 1e-12))!.read(second, own);
    const missed: number = Math.hypot(own[0]! - x, own[1]! - y);
    const turned: number = beside(2 * Math.atan2(own[5]!, own[6]!) - angle);
    assert.ok(missed <= given.near / 2 && turned <= given.close / 2, `${missed} m and ${turned} rad at ${second} s`);
    assert.ok(missed <= bound * given.distance, `${missed} m at ${second} s is beyond ${bound * given.distance}`);
    assert.ok(turned <= bound * given.angle, `${turned} at ${second} s is beyond ${bound * given.angle}`);
  }
  assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${bound}`);
  return bound;
};

describe("boundWalk", (): void => {
  const falls = { drag: 0.2, end: 0.5, restitution: 0.5 };
  const touches: readonly (readonly [string, IScene])[] = [
    ["a flat face with friction", { ...falls, ground: plate(5, 1), place: [0, 0.5], speed: [2, 0], friction: 0.3 }],
    ["a round top", { ...falls, ground: DOME, place: [0.1, 1], speed: [0.3, 0] }],
    ["an edge", { ...falls, ground: plate(1, 1), place: [1.04, 0.5], speed: [0, 0] }],
    ["a solid that it enters and leaves", { ...falls, ground: plate(5, 0.2), place: [0, 0.5], speed: [1, 0], resists: 3 }],
    ["a floor that swings and rises", {
      ...falls, ground: plate(5, 1), swing: { rises: 1, swings: 0.2 }, place: [0, 0.5], speed: [2, 0], friction: 0.3,
    }],
  ];
  // It leaves the floor with 42, 13 and 4 cm/s, and the last of these counts as none.
  const rests = { drag: 0.2, end: 0.5, restitution: 0.3, friction: 0.3, ground: plate(9, 1), place: [0, 0.2] } as const;

  test.each(touches)("a fall under a drag onto %s stays within the bound, which falls with the step", (_name, scene) => {
    const truth: readonly IMotion[] = follow(scene);
    const [coarse, fine]: readonly [number, number] = [check(scene, 1 / 2, truth), check(scene, 1 / 8, truth)];
    assert.ok(fine < coarse / 4, `${coarse} ${fine}`);
  });

  test("a bent way through a solid is bounded up to its stop, and stays there", (): void => {
    const scene: IScene = { ground: plate(5, 5), place: [0, -2], speed: [2, 0], drag: 0, end: 0.3, resists: 15 };
    const truth: readonly IMotion[] = follow(scene);
    assert.deepEqual(truth[PARTS - 1]!.speed, [0, 0]);
    const [coarse, fine]: readonly [number, number] = [check(scene, 1 / 4, truth, 0.01), check(scene, 1 / 16, truth, 0.01)];
    assert.ok(fine < coarse, `${coarse} ${fine}`);
  });

  test.each([["rolls", 2], ["slides", 6]] as const)("a ball that hops less than what counts as met and then %s stays within the bound", (_name, speed) => {
    const scene: IScene = { ...rests, speed: [speed, 0] };
    const truth: readonly IMotion[] = follow(scene);
    for (const fineness of [1 / 2, 1 / 8]) check(scene, fineness, truth);
  });

  test.each([0, 0.002])("a ball that slides under a drag until it rolls, with a push %f m ahead of the touch, stays within the bound", (rolling) => {
    const [drag, friction, begin, end]: readonly [number, number, number, number] = [0.2, 0.2, 2, 0.6];
    const scene: IScene = { ground: plate(5, 1), place: [0, RADIUS], speed: [begin, 0], drag, end, friction };
    const given: IFlightCase = prepare(scene, 1 / 2, 0.001, { rolling });
    const flown: IFlown = walk(given, scene);
    const bound: number = boundWalk(given, flown);
    assert.ok(bound > 0 && bound < Infinity, `${bound}`);
    // While it slides `v' = -k v - f` and `r w' = -f / i`. Once both agree `v' = -(k v + g b / r) / (1 + i)` with the lever `b`.
    const rub: number = friction * G;
    const goes = (second: number): number => (begin + rub / drag) * Math.exp(-drag * second) - rub / drag;
    let [low, high]: [number, number] = [0, end];
    for (let round: number = 0; round < 60; ++round) {
      const middle: number = (low + high) / 2;
      if (goes(middle) > (rub * middle) / SHARE) low = middle;
      else high = middle;
    }
    assert.ok(low > 0.1 && low < 0.5);
    const slows: number = drag / (1 + SHARE);
    /** The speed at which the drag alone would take what the push ahead takes. */
    const level: number = (G * rolling) / (RADIUS * drag);
    const rolled: number = ((goes(low) + level) * (1 - Math.exp(-slows * (end - low)))) / slows - level * (end - low);
    const expected: number = ((begin + rub / drag) * (1 - Math.exp(-drag * low))) / drag - (rub / drag) * low + rolled;
    const own: Float64Array = new Float64Array(13);
    flown.ways[flown.ways.length - 1]!.read(end, own);
    const missed: number = Math.abs(own[0]! - expected);
    const angle: number = -((rub * low * low) / (2 * SHARE) + rolled) / RADIUS;
    const turned: number = beside(2 * Math.atan2(own[5]!, own[6]!) - angle);
    assert.ok(missed <= bound * given.distance, `${missed} is beyond ${bound * given.distance}`);
    assert.ok(turned <= bound * given.angle, `${turned} is beyond ${bound * given.angle}`);
  });

  test("a walk of formulas has no error, and what no bound decides is not proved", (): void => {
    const scene: IScene = touches[0]![1];
    const given: IFlightCase = prepare(scene, 1);
    const flown: IFlown = walk(given, scene);
    assert.equal(boundWalk(given, { ...flown, first: -1 }), 0);
    const open: IFlown["marks"] = flown.marks.map((mark) => (mark.event ? { ...mark, event: { type: "open" } } : mark));
    assert.equal(boundWalk(given, { ...flown, marks: open }), Infinity);
    const { changes: _changes, ...unknown } = dragOf(0.2);
    const marks: IFlown["marks"] = flown.marks.map((mark) => ({ ...mark, outside: unknown }));
    assert.equal(boundWalk({ ...given, outside: unknown }, { ...flown, marks }), Infinity);
    // A floor that starts to slide right at the touch has another law on both sides of it.
    const { event } = flown.marks.find((mark) => mark.event?.type === "touch")!;
    assert.ok(event?.type === "touch");
    const starts: IFlightCase = prepare(scene, 1, 0.001, {
      place: { kind: "place", width: 3, times: Float64Array.of(0, event.touch.second, 10), coefficients: Float64Array.of(...Array(13).fill(0), 0.1, ...Array(10).fill(0)) },
    });
    assert.equal(boundWalk(starts, walk(starts, scene)), Infinity);
  });

  test.each([["a sphere", DOME, 0.6, 0], ["a sharp edge", plate(1, 1), RADIUS, 1]] as const)(
    "a slide and a roll on %s stay within the bound from curvature",
    (_name, ground, radius, origin) => {
      const end: number = 0.02;
      const speed: number = 0.2;
      for (const friction of [0, 0.5]) {
        const scene: IScene = { ground, place: [origin, radius], speed: [speed, 0], end, drag: 0, friction };
        const given: IFlightCase = prepare(scene, 1 / 8);
        const spin: number = friction ? -speed / RADIUS : 0;
        const start = Float64Array.of(origin, radius, 0, 0, 0, 0, 1, speed, 0, 0, 0, 0, spin);
        const flown = walkFlight(given, start, 0, end);
        const bound: number = boundWalk(given, flown);
        assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${friction} ${bound}`);
        // The solid rises by t³/6 and the same acceleration acts on the centre.
        // Those terms cancel in the frame of the solid, so the same circle applies.
        const place = curve("place", [0, 0, 0]);
        place.coefficients[7] = 1 / 6;
        const outside: NonNullable<IFlightCase["outside"]> = {
          ...dragOf(0),
          read: (second, _state, out) => out.set([0, second, 0, 0, 0, 0]),
          changes: { knots: [], read: (_from, to) => ({
            force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
          }) },
        };
        const moving = { ...prepare(scene, 1 / 8, 0.001, { place }), outside };
        const carried = walkFlight(moving, start, 0, end);
        const error = boundWalk(moving, carried);
        assert.ok(error > 0 && error * moving.distance <= moving.near / 2, `${friction} ${error}`);
        const { varies: _varies, ...missing } = outside;
        const unknown = { ...moving, outside: missing };
        assert.equal(boundWalk(unknown, walkFlight(unknown, start, 0, end)), Infinity);
        // Energy on the circle gives the angular speed at any angle, independently of contact impulses.
        const rate = (theta: number): number =>
          Math.sqrt(speed * speed + (2 * G * radius * (1 - Math.cos(theta))) / (friction ? 1 + SHARE : 1)) / radius;
        const own: Float64Array = new Float64Array(13);
        let theta: number = 0;
        const h: number = end / 1024;
        for (let k: number = 1; k <= 1024; ++k) {
          const a: number = rate(theta);
          const b: number = rate(theta + h * a / 2);
          const c: number = rate(theta + h * b / 2);
          theta += h * (a + 2 * b + 2 * c + rate(theta + h * c)) / 6;
          if (k % 32 !== 0) continue;
          const second: number = k * h;
          flown.ways.find((way) => way.end >= second)!.read(second, own);
          assert.ok(Math.hypot(own[0]! - origin - radius * Math.sin(theta), own[1]! - radius * Math.cos(theta)) <= bound * given.distance);
          const rotated: number = friction ? -radius * theta / RADIUS : 0;
          assert.ok(beside(2 * Math.atan2(own[5]!, own[6]!) - rotated) <= bound * given.angle);
          carried.ways.find((way) => way.end >= second)!.read(second, own);
          assert.ok(Math.hypot(own[0]! - origin - radius * Math.sin(theta),
            own[1]! - radius * Math.cos(theta) - second ** 3 / 6) <= error * moving.distance);
          assert.ok(beside(2 * Math.atan2(own[5]!, own[6]!) - rotated) <= error * moving.angle);
        }
      }
    },
  );

  test("a slide on a rising floor and a stop inside it use the relative acceleration", (): void => {
    const end: number = 0.15;
    const rises: number = 1.5;
    const load: number = G + rises;
    const swing = { rises, swings: 0 };
    const floor: IScene = { ground: plate(3, 3), place: [0, RADIUS], speed: [3, 0], end, drag: 0, swing, friction: 0.2 };
    const slab: IScene = { ground: plate(3, 3), place: [0, -1], speed: [0, 1], end, drag: 0, swing, resists: 15 };
    for (const scene of [floor, slab]) {
      const given = prepare(scene, 1 / 4);
      const flown = walk(given, scene);
      const bound = boundWalk(given, flown);
      assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${bound}`);
      const own: Float64Array = new Float64Array(13);
      for (let part: number = 1; part <= 32; ++part) {
        const second: number = part * end / 32;
        flown.ways.find((way) => way.end >= second)!.read(second, own);
        const height: number = rises * second * second / 2;
        const free: number = Math.min(second, 1 / (load + 15));
        const y: number = height + (scene === floor ? RADIUS : -1 + free - (load + 15) * free * free / 2);
        const x: number = scene === floor ? 3 * second - 0.2 * load * second * second / 2 : 0;
        assert.ok(Math.hypot(own[0]! - x, own[1]! - y) <= bound * given.distance);
        const angle: number = scene === floor ? -0.2 * load * second * second / (2 * SHARE * RADIUS) : 0;
        assert.ok(beside(2 * Math.atan2(own[5]!, own[6]!) - angle) <= bound * given.angle);
      }
    }
  });

  test("a landing transfers the flight error into a convex slide while the load stays positive", (): void => {
    const t = 0.1, radius = RADIUS + 0.5;
    const outside: NonNullable<IFlightCase["outside"]> = {
      ...dragOf(0), read: (at, _state, out) => out.set([0, at, 0, 0, 0, 0]),
      changes: { knots: [], read: (_from, to) => ({
        force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
    };
    for (const speed of [0.1, 3]) {
      const scene: IScene = {
        ground: DOME, place: [-speed * t, radius + G * t * t / 2 - t ** 3 / 6],
        speed: [speed, 0], end: t + 0.02, drag: 0,
      };
      const given = { ...prepare(scene, 1 / 8), outside };
      const flown = walk(given, scene);
      assert.ok(Math.abs(flown.touches[0]!.second - t) < 1e-5);
      if (speed ** 2 > G * radius) {
        assert.ok(flown.stretches.every(({ kind }) => kind === "flies"));
        continue;
      }
      const bound = boundWalk(given, flown);
      assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${bound}`);
      // After landing θ'' = (G - t) sin θ / radius lies between 0 and G θ / radius.
      const k = Math.sqrt(G / radius);
      const state = new Float64Array(13);
      for (let i = 1; i <= 16; ++i) {
        const dt = (scene.end - t) * i / 16;
        flown.ways.find((way) => way.end >= t + dt)!.read(t + dt, state);
        for (const angle of [speed * dt / radius, speed * Math.sinh(k * dt) / (k * radius)])
          assert.ok(Math.hypot(state[0]! - radius * Math.sin(angle), state[1]! - radius * Math.cos(angle)) <= bound * given.distance);
      }
    }
  });

  test("normal work bounds a train of small rebounds on a dome", (): void => {
    const t = 0.1, radius = RADIUS + 0.5, restitution = 0.004;
    const end = t + 0.02;
    const outside: NonNullable<IFlightCase["outside"]> = {
      ...dragOf(0), read: (at, _state, out) => out.set([0, at, 0, 0, 0, 0]),
      changes: { knots: [], read: (_from, to) => ({
        force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
    };
    const scene: IScene = {
      ground: DOME, place: [0, radius + G * t * t / 2 - t ** 3 / 6],
      speed: [0, 0], end, restitution, drag: 0,
    };
    const given = { ...prepare(scene, 1 / 8), outside };
    const flown = walk(given, scene);
    assert.equal(flown.touches.length, 1);
    assert.ok(flown.marks.some(({ support }) => support === 0));
    const bound = boundWalk(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${bound}`);
    // The first hop has exact height u h - (G-t) h²/2 + h³/6. Each subsequent
    // peak is lower because the downward acceleration decreases throughout.
    const u = restitution * (G * t - t ** 2 / 2);
    const peak = u ** 2 / (2 * (G - end));
    const state = new Float64Array(13);
    for (let i = 1; i <= 32; ++i) {
      const h = (end - t) * (i / 32) ** 2;
      flown.ways.find((way) => way.end >= t + h)!.read(t + h, state);
      const y = u * h - (G - t) * h ** 2 / 2 + h ** 3 / 6;
      for (const height of y > 0 ? [y] : [0, peak])
        assert.ok(Math.abs(state[1]! - radius - height) <= bound * given.distance);
    }
  });

  test("a limit can hold on shorter spans through landing and support", (): void => {
    const t = 0.1;
    for (const ground of [plate(3, 1), DOME]) {
      const top = ground === DOME ? 0.5 : 0;
      const scene: IScene = {
        ground, place: [-0.1 * t, top + RADIUS + G * t * t / 2 - t ** 3 / 6],
        speed: [0.1, 0], end: t + 0.02, drag: 0,
      };
      for (const open of [false, true]) {
        let split = false;
        const outside: NonNullable<IFlightCase["outside"]> = {
          ...dragOf(0), read: (at, _state, out) => out.set([0, at, 0, 0, 0, 0]),
          changes: { knots: [], read: (_from, to) => ({
            force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
          }) },
          limits: [{ type: "parts", statement: 3, over: (at) => at - 0.2, bound: {
            knots: [], most: (_from, to) => to - 0.2,
            range: (from, to) => {
              if (to - from > 0.001) split = true;
              return [from - 0.2, to - from > 0.001 || (open && to > 0.11) ? 1 : to - 0.2];
            },
          } }],
        };
        const given = { ...prepare(scene, 1 / 8), outside };
        const flown = walk(given, scene);
        assert.equal(flown.parted.length, 0);
        assert.ok(flown.marks.some(({ support }) => support === 0));
        const bound = boundWalk(given, flown);
        assert.ok(split);
        if (open) assert.equal(bound, Infinity);
        else assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${top} m: ${bound}`);
      }
    }
  });

  test("a competing obstacle has to clear both sides of a jump in the event window", (): void => {
    const scene: IScene = { ground: plate(3, 1), place: [0, 1], speed: [0, 0], drag: 0, end: 1 };
    for (const [before, after] of [[2, 3], [1, 2], [2, 1]] as const) {
      const coefficients = new Float64Array(24);
      coefficients[4] = before;
      coefficients[16] = after;
      const place = { ...curve("place", [0, 0, 0]), times: Float64Array.of(0, 0.5, 1), coefficients };
      const wall = { ...prepare(scene, 1).solids[0]!, body: 2, place, solid: DOME.solid };
      const given = prepare(scene, 1 / 4, 0.001, {}, undefined, [wall]);
      const state = Float64Array.of(0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
      for (const end of [0.5, 0.501])
        assert.equal(clearsWindow(given, state, 0.5, 0.499, end, 0.001, 0), before > 1 && after > 1);
    }
  });

  test.each([
    ["sliding", 0.01, 0.004], ["gripping", 0.2, 0.004], ["inelastic", 0.01, 0],
  ] as const)("the %s landing on a dome bounds the total friction impulse", (_kind, friction, restitution) => {
    const hit = 0.1, speed = 0.1, drag = 0.125;
    // Integrating linear drag gives this launch for an impact at the summit.
    const travel = -Math.expm1(-drag * hit) / drag;
    const scene: IScene = {
      ground: DOME, place: [-speed * travel, 0.6 + G * (hit - travel) / drag], speed: [speed, 0],
      end: hit + 0.002, restitution, friction, drag,
    };
    const given = prepare(scene, 1 / 16);
    const flown = walk(given, scene);
    assert.equal(flown.touches.length, 1);
    assert.ok(flown.marks.some(({ support }) => support === 0));
    assert.equal(flown.first, 0);
    const bound = boundWalk(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, String(bound));
    const state = new Float64Array(13);
    // Include the first rise, descent and the motion after the next landing.
    for (const h of [0.0002, 0.0006, 0.001, 0.002]) {
      const end = hit + h;
      const truth = follow({ ...scene, end })[PARTS - 1]!;
      flown.ways.find((way) => way.end >= end)!.read(end, state);
      assert.ok(Math.hypot(state[0]! - truth.place[0], state[1]! - truth.place[1]) <= bound * given.distance);
      assert.ok(beside(2 * Math.atan2(state[5]!, state[6]!) - truth.angle) <= bound * given.angle);
    }
  });

  test("an oblique impact bounds the slide between later curved rebounds", (): void => {
    const t = 0.1, speed = 0.1;
    const scene: IScene = {
      ground: DOME, place: [-speed * t, 0.6 + G * t * t / 2], speed: [speed, 0],
      end: t + 0.02, restitution: 0.004, drag: 0,
    };
    const truth = follow(scene);
    const given = { ...prepare(scene, 1 / 8), outside: dragOf(0) };
    const flown = walk(given, scene);
    assert.ok(flown.marks.some(({ support }) => support === 0));
    const bound = boundWalk(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${bound}`);
    const state = new Float64Array(13);
    for (const [index, { place: [x, y] }] of truth.entries()) {
      const at = scene.end * ((index + 1) / truth.length);
      flown.ways.find((way) => way.end >= at)!.read(at, state);
      assert.ok(Math.hypot(state[0]! - x, state[1]! - y) <= bound * given.distance);
    }
  });

  test.each(["before", "after"])("a near miss %s the only touch of a moving floor stays separate", (side) => {
    const hit = 0.2, bounce = 0.8;
    const scene: IScene = {
      ground: plate(3, 1), place: [0, RADIUS + G * hit * hit / 2], speed: [1, 0],
      end: 0.32, drag: 0, restitution: bounce,
    };
    // The changing force is parallel to the floor, so the vertical motion is ballistic.
    const outside: NonNullable<IFlightCase["outside"]> = {
      ...dragOf(0), read: (at, _state, out) => out.set([0, 0, at, 0, 0, 0]),
      changes: { knots: [], read: (_from, to) => ({
        force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
    };
    for (const gap of [0.01, 1e-9]) {
      const coefficients = new Float64Array(24);
      const before = side === "before";
      const cut = before ? 0.05 : 0.25;
      const elapsed = cut - hit;
      const rise = bounce * G * hit;
      // The floor follows the ball on just one side of the jump. At the
      // known impact time it is stationary, with its upper face at height zero.
      if (before) coefficients.set([G * hit * hit / 2 - gap, 0, -G / 2], 4);
      else coefficients.set([elapsed * (rise - G * elapsed / 2) - gap, rise - G * elapsed, -G / 2], 16);
      const place = { ...curve("place", [0, 0, 0]), times: Float64Array.of(0, cut, 1), coefficients };
      const given = { ...prepare(scene, 1 / 4, 0.001, { place }), outside };
      const flown = walk(given, scene);
      assert.equal(flown.touches.length, 1);
      assert.ok(Math.abs(flown.touches[0]!.second - hit) < 1e-10);
      const bound = boundWalk(given, flown);
      if (gap < 1e-8) {
        assert.ok(flown.missed !== undefined && flown.missed <= gap + 1e-11);
        assert.equal(bound, Infinity);
      } else {
        assert.ok(bound > 0 && bound * given.distance <= given.near / 2, String(bound));
        const state = new Float64Array(13);
        flown.ways[flown.ways.length - 1]!.read(scene.end, state);
        const t = scene.end - hit;
        const y = RADIUS + t * (rise - G * t / 2);
        const z = scene.end * scene.end * scene.end / 6;
        assert.ok(Math.hypot(state[1]! - y, state[2]! - z) <= bound * given.distance);
      }
    }
  });

  test("a later hit cannot erase a near miss before a different contact", (): void => {
    const scene: IScene = {
      ground: plate(3, 1), place: [0, RADIUS + G * 0.02], speed: [1, 0], end: 0.28, drag: 0, restitution: 0.8,
    };
    const outside: NonNullable<IFlightCase["outside"]> = {
      ...dragOf(0), read: (at, _state, out) => out.set([0, 0, at, 0, 0, 0]),
      changes: { knots: [], read: (_from, to) => ({
        force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
    };
    for (const gap of [0.01, 1e-9]) {
      // For the first 50 ms a wall follows at constant gap. After that it stays
      // at x = 0.34. The ball bounces off the floor at 0.2 s, then the wall at 0.24 s.
      const coefficients = new Float64Array(24);
      coefficients.set([3 + RADIUS + gap, 1, 0, 0, 0.5]);
      coefficients.set([3 + RADIUS + 0.24, 0, 0, 0, 0.5], 12);
      const place = { ...curve("place", [0, 0, 0]), times: Float64Array.of(0, 0.05, 1), coefficients };
      const wall = { ...prepare(scene, 1).solids[0]!, body: 2, place };
      const given = { ...prepare(scene, 1 / 4, 0.001, {}, undefined, [wall]), outside };
      const flown = walk(given, scene);
      assert.deepEqual(flown.touches.map(({ solid }) => solid), [0, 1]);
      const bound = boundWalk(given, flown);
      if (gap < 1e-8) {
        assert.ok(flown.missed !== undefined && flown.missed <= gap + 1e-12);
        assert.equal(bound, Infinity);
      } else assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${bound}`);
    }
  });

  test("a tie must hold inside a resisting solid as well as at entry and exit", (): void => {
    const scene: IScene = {
      ground: plate(5, 0.2), place: [0, 0.5], speed: [1, 0], drag: 0.2, end: 0.5, resists: 3,
    };
    const truth = follow(scene);
    for (const open of [false, true]) {
      const outside: NonNullable<IFlightCase["outside"]> = {
        ...dragOf(scene.drag),
        limits: [{ type: "parts", statement: 1, over: () => -1, bound: {
          knots: [], most: () => -1,
          range: (a, b) => [-1, open && a <= 0.35 && b >= 0.35 ? 1 : -1],
        } }],
      };
      const given = { ...prepare(scene, 1 / 8), outside };
      const flown = walk(given, scene);
      assert.ok(flown.touches[0]!.second < 0.35 && flown.exits[0]!.second > 0.35);
      const bound = boundWalk(given, flown);
      if (open) assert.equal(bound, Infinity);
      else {
        assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${bound}`);
        const state = new Float64Array(13);
        flown.ways[flown.ways.length - 1]!.read(scene.end, state);
        const [x, y] = truth[truth.length - 1]!.place;
        assert.ok(Math.hypot(state[0]! - x, state[1]! - y) <= bound * given.distance);
      }
    }
  });

  test.each(["corner", "corridor"])("elastic reflections under drag in a %s admit either contact order", (kind) => {
    const corner = kind === "corner", gap = 0.003;
    const scene: IScene = {
      ground: plate(1, 2), place: [0, corner ? RADIUS + gap : 0], speed: [1, corner ? -1 : 0],
      end: corner ? 0.007 : 0.019, drag: 0.1, restitution: 1,
    };
    const wall = { ...prepare(scene, 1).solids[0]!, body: 2, place: curve("place", [1 + RADIUS + gap, 1, 0]) };
    const first = corner ? {} : { place: curve("place", [-1 - RADIUS - gap, 1, 0]) };
    const given = { ...prepare(scene, 1, 0.001, first, undefined, [wall]), gravity: ZERO };
    const flown = walk(given, scene);
    assert.equal(flown.stopped, null);
    assert.equal(flown.touches.length, corner ? 2 : 3);
    if (corner) assert.ok(Math.abs(flown.touches[0]!.second - flown.touches[1]!.second) < 1e-7);
    const bound = boundReflections(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, String(bound));
    const kept = boundWalk(given, flown);
    assert.ok(kept > 0 && kept * given.distance <= given.near / 2, String(kept));
    const state = new Float64Array(13);
    for (let part = 1; part <= 64; ++part) {
      const t = scene.end * part / 64;
      const travel = -Math.expm1(-scene.drag * t) / scene.drag;
      const x = corner ? gap - Math.abs(travel - gap) : gap - Math.abs((travel + gap) % (4 * gap) - 2 * gap);
      const y = corner ? RADIUS + Math.abs(travel - gap) : 0;
      flown.ways.find((way) => way.end >= t)!.read(t, state);
      assert.ok(Math.hypot(state[0]! - x, state[1]! - y) <= Math.min(bound, kept) * given.distance);
    }
    const moving = { ...wall, place: curve("place", [1 + RADIUS + gap, 1, 0], [0.01, 0, 0]) };
    assert.equal(boundReflections({ ...given, solids: [given.solids[0]!, moving] }, flown), Infinity);
  });

  test.each([0.25, 0.75])("independent faces lose speed at a corner with restitution %s", (restitution) => {
    const gap = 0.003;
    const scene: IScene = {
      ground: plate(1, 2), place: [0, RADIUS + gap], speed: [1, -1],
      end: 0.007, drag: 0.1, restitution,
    };
    const wall = { ...prepare(scene, 1).solids[0]!, body: 2, place: curve("place", [1 + RADIUS + gap, 1, 0]) };
    const given = { ...prepare(scene, 1, 0.001, {}, undefined, [wall]), gravity: ZERO };
    const flown = walk(given, scene);
    assert.equal(flown.touches.length, 2);
    assert.equal(flown.stopped, null);
    const direct = boundReflections(given, flown);
    const kept = boundWalk(given, flown);
    assert.ok(Math.max(direct, kept) * given.distance <= given.near / 2);
    const state = new Float64Array(13);
    for (let part = 1; part <= 64; ++part) {
      const t = scene.end * part / 64;
      const travel = -Math.expm1(-scene.drag * t) / scene.drag;
      const x = travel <= gap ? travel : gap - restitution * (travel - gap);
      flown.ways.find((way) => way.end >= t)!.read(t, state);
      assert.ok(Math.hypot(state[0]! - x, state[1]! - (RADIUS + gap - x)) <= Math.min(direct, kept) * given.distance);
    }
  });

  test.each([0, 0.15])("the first coupled touch bounds the handoff to a floor rising at %s", (rise) => {
    const end = 0.1, drag = 0.2, hit = 0.071;
    const travel = (t: number) => -Math.expm1(-drag * t) / drag;
    const scene: IScene = {
      ground: plate(3, 1), place: [0, RADIUS + travel(hit) + rise * hit], speed: [0.2, -1],
      end, drag, restitution: 0.7,
    };
    const floor = { keeps: false, place: curve("place", [0, 0, 0], [0, rise, 0]) };
    const given = { ...prepare(scene, 1, 0.001, floor), gravity: ZERO };
    const flown = walk(given, scene);
    assert.ok(flown.stopped && flown.stepped);
    assert.equal(flown.stopped.impulse, null);
    assert.equal(flown.touches.length, 0);
    const error = boundWalk(given, flown);
    assert.ok(error * given.distance <= given.near / 2, String(error));
    assert.ok(Math.abs(flown.stopped.second - hit) < given.time!);
    assert.ok(Math.hypot(flown.stopped.point.x - 0.2 * travel(hit), flown.stopped.point.y - rise * hit) <= error * given.distance);
    const kept = keepSteps(given, flown, given.report.open(), () => assert.fail("Repeated an enclosed approach"));
    assert.equal(kept.flight, flown);
    assert.equal(boundWalk({ ...given, time: 1e-12 }, flown), Infinity);
    const other = { ...given.solids[0]!, body: 2 };
    const pair = { ...prepare(scene, 1, 0.001, floor, undefined, [other]), gravity: ZERO };
    const tied = walk(pair, scene);
    assert.equal(tied.stopped?.solid, 0);
    assert.equal(boundWalk(pair, tied), Infinity);
  });

  test.each([-1, 1])("a coupled touch straddles a step boundary on side %i", (side) => {
    const drag = 0.2, step = 1 / 60, decay = Math.exp(-drag * step);
    // Four trapezoids with exact exponential endpoint speeds place
    // the computed touch within a nanometre of the step boundary.
    const travel = step * (1 + decay) / 2 * (1 + decay) * (1 + decay * decay) + side * 1e-9;
    const hit = -Math.log1p(-drag * travel) / drag;
    const scene: IScene = {
      ground: plate(3, 1), place: [0, RADIUS + travel], speed: [0.2, -1], end: 0.1, drag,
    };
    const given = { ...prepare(scene, 1, 0.001, { keeps: false }), gravity: ZERO };
    const flown = walk(given, scene);
    assert.ok(flown.stopped && flown.incoming);
    assert.equal(flown.stopped.impulse, null);
    assert.ok((flown.stopped.second - 4 * step) * side > 0);
    assert.ok(Math.abs(flown.stopped.second - 4 * step) < 2e-9);
    assert.ok(Math.abs(flown.stopped.second - hit) <= given.time!);
    const error = boundWalk(given, flown);
    assert.ok(error * given.distance <= given.near / 2, String(error));
    assert.ok(Math.abs(flown.stopped.point.x - 0.2 * travel) <= error * given.distance);
    assert.equal(boundWalk(given, { ...flown, until: flown.stopped.second }), Infinity);
    const kept = keepSteps(given, flown, given.report.open(), () => assert.fail("Repeated an enclosed touch"));
    assert.equal(kept.flight, flown);
  });

  test("a turning coupled floor requires the tie to hold through the touch", (): void => {
    const drag = 0.2, hit = 0.071, swings = 0.5;
    const angle = 2 * Math.atan(swings * hit);
    const height = RADIUS / Math.cos(angle);
    const scene: IScene = {
      ground: plate(3, 1), swing: { rises: 0, swings }, speed: [0, -1],
      place: [0, height - Math.expm1(-drag * hit) / drag], end: 0.1, drag,
    };
    for (const uncertain of [false, true]) {
      const outside: NonNullable<IFlightCase["outside"]> = {
        ...dragOf(drag), limits: [{ type: "parts", statement: 7, over: () => -1, bound: {
          knots: [], most: () => -1,
          range: (a, b) => [-1, uncertain && a <= hit && b >= hit ? 1 : -1],
        } }],
      };
      const given = { ...prepare(scene, 1, 0.001, { keeps: false }), gravity: ZERO, outside };
      const flown = walk(given, scene);
      assert.ok(flown.stopped);
      assert.equal(flown.stopped.impulse, null);
      assert.deepEqual(flown.parted, []);
      const error = boundWalk(given, flown);
      if (uncertain) {
        assert.equal(error, Infinity);
        continue;
      }
      assert.ok(error * given.distance <= given.near / 2);
      const { second, point, normal } = flown.stopped;
      assert.ok(Math.abs(second - hit) <= given.time!);
      assert.ok(Math.abs(Math.atan2(-normal.x, normal.y) - angle) <= error * given.angle);
      assert.ok(Math.hypot(point.x - RADIUS * Math.sin(angle),
        point.y - height + RADIUS * Math.cos(angle)) <= error * given.distance);
    }
  });

  test("the error window of one touch must exclude the next solid", (): void => {
    const scene: IScene = {
      ground: plate(3, 1), place: [0, RADIUS + G * 0.02], speed: [1, 0], end: 0.28, drag: 0, restitution: 0.8,
    };
    const outside: NonNullable<IFlightCase["outside"]> = {
      ...dragOf(0), read: (at, _state, out) => out.set([0, 0, at, 0, 0, 0]),
      changes: { knots: [], read: (_from, to) => ({
        force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
    };
    for (const delay of [0.035, 1e-8]) {
      const wall = { ...prepare(scene, 1).solids[0]!, body: 2, place: curve("place", [3 + RADIUS + 0.2 + delay, 0.5, 0]) };
      const given = { ...prepare(scene, 1 / 4, 0.001, {}, undefined, [wall]), outside };
      const flown = walk(given, scene);
      assert.deepEqual(flown.touches.map(({ solid }) => solid), [0, 1]);
      const bound = boundWalk(given, flown);
      if (delay < 1e-7) assert.equal(bound, Infinity);
      else {
        const state = new Float64Array(13);
        flown.ways[flown.ways.length - 1]!.read(scene.end, state);
        const x = 0.2 + delay - 0.8 * (scene.end - 0.2 - delay);
        const y = RADIUS + 0.8 * G * 0.2 * 0.08 - G * 0.08 ** 2 / 2;
        assert.ok(bound * given.distance <= given.near / 2, `${bound}`);
        assert.ok(Math.hypot(state[0]! - x, state[1]! - y, state[2]! - scene.end ** 3 / 6) <= bound * given.distance);
      }
    }
  });

  test.each(["slide", "hop"])("a convex %s crosses a change in carrier acceleration", (kind) => {
    const hop = kind === "hop";
    const cut = hop ? 1 / 2048 : 1 / 256, end = cut * 2;
    const speed = hop ? 0 : 0.2, lift = hop ? 0.004 : 0;
    const scene: IScene = {
      ground: DOME, place: [0, 0.6], speed: [speed, lift], end, drag: 0, restitution: hop ? 0.01 : 0,
    };
    const coefficients = new Float64Array(24);
    coefficients[6] = 0.5;
    coefficients.set([cut * cut / 2, cut, -0.5, 0], 16);
    const place = { ...curve("place", [0, 0, 0]), times: Float64Array.of(0, cut, 1), coefficients };
    const given = prepare(scene, 1 / 8, 0.001, { place });
    const flown = walk(given, scene);
    assert.ok(flown.ways.some((way) => way.end === cut));
    assert.ok(flown.marks.every(({ support }) => support === 0));
    const bound = boundWalk(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, String(bound));
    const state = new Float64Array(13);
    let theta = 0, rate = speed / 0.6;
    const h = end / 1024;
    for (let i = 1; i <= 1024; ++i) {
      const t = i * h;
      // On the circle the tangential acceleration is the effective
      // gravity times sin(theta). Integrate independently in its frame.
      const gravity = t <= cut ? G + 1 : G - 1;
      rate += h * gravity * Math.sin(theta) / 1.2;
      theta += h * rate;
      rate += h * gravity * Math.sin(theta) / 1.2;
      if (i % 32 !== 0) continue;
      const after = Math.max(0, t - cut);
      const rise = t * t / 2 - after * after;
      const clearance = lift * t - G * t * t / 2 - rise;
      // The first return is after the join. From then on each peak is
      // at most e² times the first height bound with the weaker gravity.
      const later = 0.01 * 0.01 * lift * lift / (2 * (G - 1));
      const heights = hop ? clearance > 0 ? [clearance] : [0, later] : [0];
      flown.ways.find((way) => way.end >= t)!.read(t, state);
      for (const height of heights)
        assert.ok(Math.hypot(state[0]! - 0.6 * Math.sin(theta),
          state[1]! - 0.6 * Math.cos(theta) - rise - height) <= bound * given.distance);
    }
    coefficients[17] = -cut;
    assert.equal(boundWalk(given, walk(given, scene)), Infinity);
  });

  test("a dome falls away faster than gravity after supporting the ball", (): void => {
    const cut = 1 / 256, end = cut * 2;
    const scene: IScene = { ground: DOME, place: [0, 0.6], speed: [0.2, 0], end, drag: 0 };
    const coefficients = new Float64Array(24);
    coefficients[18] = -8;
    const place = { ...curve("place", [0, 0, 0]), times: Float64Array.of(0, cut, 1), coefficients };
    const given = prepare(scene, 1 / 8, 0.001, { place });
    const flown = walk(given, scene);
    const departure = flown.marks.findIndex(({ event }) => event?.type === "departure");
    assert.ok(departure > 0);
    assert.equal(flown.ways[departure]!.start, cut);
    const bound = boundWalk(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, String(bound));
    const state = new Float64Array(13);
    // Integrate the angle while the normal force is positive. After the
    // switch the relative acceleration points out of the tangent plane.
    let theta = 0, rate = scene.speed[0] / 0.6;
    const h = end / 1024;
    for (let i = 1; i <= 1024; ++i) {
      const t = i * h;
      if (t <= cut) {
        rate += h * G * Math.sin(theta) / 1.2;
        theta += h * rate;
        rate += h * G * Math.sin(theta) / 1.2;
      }
      if (i % 32 !== 0) continue;
      flown.ways.find((way) => way.end >= t)!.read(t, state);
      const dt = Math.max(0, t - cut);
      const x = 0.6 * (Math.sin(theta) + dt * rate * Math.cos(theta));
      const y = 0.6 * (Math.cos(theta) - dt * rate * Math.sin(theta)) - G * dt ** 2 / 2;
      assert.ok(Math.hypot(state[0]! - x, state[1]! - y) <= bound * given.distance);
    }
    coefficients[17] = -1;
    assert.equal(boundWalk(given, walk(given, scene)), Infinity);
  });

  test("a roll loses its load at a force jump without losing spin", (): void => {
    const cut = 1 / 512, end = 2 * cut, speed = 0.6;
    const scene: IScene = { ground: DOME, place: [0, 0.6], speed: [speed, 0], end, drag: 0, friction: 0.2 };
    const outside: NonNullable<IFlightCase["outside"]> = {
      ...dragOf(0), jumps: [cut],
      read: (t, _state, out) => out.set([0, t < cut ? 0 : 2 * G, 0, 0, 0, 0]),
      changes: { knots: [cut], read: (from) => ({
        force: { terms: [from < cut ? 0 : 2 * G, 0, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
    };
    const given = { ...prepare(scene, 1 / 16), outside };
    const start = Float64Array.of(0, 0.6, 0, 0, 0, 0, 1, speed, 0, 0, 0, 0, -speed / RADIUS);
    const flown = walkFlight(given, start, 0, end);
    assert.ok(flown.marks.some(({ event }) => event?.type === "departure"));
    const bound = boundWalk(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, String(bound));
    // While rolling, energy fixes the speed. At lift the angular speed
    // stays fixed while the centre rises along a parabola.
    let theta = 0;
    const rate = (angle: number) => Math.sqrt(speed ** 2 + 1.2 * G * (1 - Math.cos(angle)) / (1 + SHARE)) / 0.6;
    const h = cut / 1024;
    for (let i = 0; i < 1024; ++i) theta += h * rate(theta + h * rate(theta) / 2);
    const state = new Float64Array(13);
    for (let i = 1; i <= 32; ++i) {
      const dt = i * cut / 32, t = cut + dt;
      flown.ways.find((way) => way.end >= t)!.read(t, state);
      const x = 0.6 * (Math.sin(theta) + dt * rate(theta) * Math.cos(theta));
      const y = 0.6 * (Math.cos(theta) - dt * rate(theta) * Math.sin(theta)) + G * dt ** 2 / 2;
      assert.ok(Math.hypot(state[0]! - x, state[1]! - y) <= bound * given.distance);
      const spin = -0.6 * (theta + dt * rate(theta)) / RADIUS;
      assert.ok(beside(2 * Math.atan2(state[5]!, state[6]!) - spin) <= bound * given.angle);
    }
    const { varies: _varies, ...unknown } = outside;
    const missing = { ...given, outside: unknown };
    assert.equal(boundWalk(missing, walkFlight(missing, start, 0, end)), Infinity);
  });

  test("an elastic hop on a dome needs no contraction of peak height", (): void => {
    const lift = 0.004, period = 2 * lift / G;
    const scene: IScene = { ground: DOME, place: [0, 0.6], speed: [0, lift], end: 4 * period, drag: 0, restitution: 1 };
    const given = prepare(scene, 1 / 8);
    const flown = walk(given, scene);
    assert.ok(flown.marks.every(({ support }) => support === 0));
    const bound = boundWalk(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, String(bound));
    const state = new Float64Array(13);
    for (let i = 1; i <= 64; ++i) {
      const t = scene.end * i / 64, dt = t % period;
      flown.ways.find((way) => way.end >= t)!.read(t, state);
      assert.ok(Math.abs(state[1]! - 0.6 - dt * (lift - G * dt / 2)) <= bound * given.distance);
    }
  });

  test("a flat support switches acceleration without changing velocity", (): void => {
    const change = 1 / 16, end = 1 / 8;
    const scene: IScene = { ground: plate(3, 1), place: [0, RADIUS], speed: [3, 0], end, drag: 0, friction: 0.2 };
    const coefficients = new Float64Array(24);
    coefficients[6] = 0.5;
    coefficients.set([change ** 2 / 2, change, -0.5, 0], 16);
    const place = { ...curve("place", [0, 0, 0]), times: Float64Array.of(0, change, 1), coefficients };
    const given = prepare(scene, 1 / 4, 0.001, { place });
    const flown = walk(given, scene);
    assert.ok(flown.ways.some((way) => way.end === change));
    const bound = boundWalk(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${bound}`);
    const state = new Float64Array(13);
    for (let i = 1; i <= 32; ++i) {
      const t = end * i / 32;
      flown.ways.find((way) => way.end >= t)!.read(t, state);
      const rise = t * t / 2 - Math.max(0, t - change) ** 2;
      const loss = 0.2 * (G * t * t / 2 + rise);
      assert.ok(Math.hypot(state[0]! - (3 * t - loss), state[1]! - RADIUS - rise) <= bound * given.distance);
    }
    coefficients[17] = -change;
    assert.equal(boundWalk(given, walk(given, scene)), Infinity);
  });

  test("a cubic carrier changes the load throughout a slide and a passage", (): void => {
    const end = 0.12;
    const jerk = 3;
    const place = curve("place", [0, 0, 0]);
    place.coefficients[7] = jerk / 6;
    for (const slide of [true, false]) {
      const scene: IScene = {
        ground: plate(3, 3), end, drag: 0,
        ...(slide ? { place: [0, RADIUS] as const, speed: [3, 0] as const, friction: 0.2 }
          : { place: [0, -1] as const, speed: [0, 1] as const, resists: 15 }),
      };
      const given = prepare(scene, 1 / 4, 0.001, { place });
      const flown = walk(given, scene);
      const bound = boundWalk(given, flown);
      assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${slide} ${bound}`);
      const stop = 2 / (G + 15 + Math.sqrt((G + 15) ** 2 + 2 * jerk));
      const state = new Float64Array(13);
      for (let part = 1; part <= 32; ++part) {
        const t = end * part / 32;
        flown.ways.find((way) => way.end >= t)!.read(t, state);
        const rise = jerk * t ** 3 / 6;
        const loss = 0.2 * (G * t * t / 2 + rise);
        const free = Math.min(t, stop);
        const y = rise + (slide ? RADIUS : -1 + free - (G + 15) * free * free / 2 - jerk * free ** 3 / 6);
        assert.ok(Math.hypot(state[0]! - (slide ? 3 * t - loss : 0), state[1]! - y) <= bound * given.distance);
        if (slide)
          assert.ok(beside(2 * Math.atan2(state[5]!, state[6]!) + loss / (SHARE * RADIUS)) <= bound * given.angle);
      }
    }
  });

  test("a low rebound delays braking of spin until the last landing", (): void => {
    const end = 0.12, leave = 0.02, restitution = 0.5;
    const scene: IScene = { ground: plate(2, 1), place: [0, RADIUS], speed: [0, leave], end, drag: 0 };
    const depth = 1e-5;
    const pressure = G / (Math.PI * depth * (3 * RADIUS - depth) / 3);
    const pressed = { area: 1, rows: [{ force: pressure, depth }], greatest: 0.01 };
    const settles = 2 * leave / (G * (1 - restitution));
    const brake = G * Math.sqrt(2 * RADIUS * depth) / (3 * SHARE * RADIUS ** 2);
    for (const layer of [{ compliance: depth / G }, { compliance: null, pressed }]) {
      const response = { friction: 0.5, restitution, stated: true, ...layer };
      const given = prepare(scene, 1 / 2, 0.001, { response });
      const flown = walkFlight(given, Float64Array.of(0, RADIUS, 0, 0, 0, 0, 1, 0, leave, 0, 0, 4, 0), 0, end);
      const bound = boundWalk(given, flown);
      assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${bound}`);
      const own = new Float64Array(13);
      for (let i = 1; i <= 32; ++i) {
        const t = i * end / 32;
        flown.ways.find((way) => way.end >= t)!.read(t, own);
        const angle = 4 * t - brake * Math.max(0, t - settles) ** 2 / 2;
        assert.ok(beside(2 * Math.atan2(own[4]!, own[6]!) - angle) <= bound * given.angle);
      }
    }
  });

  test.each(["spring", "layer"])("curved rolling and spin on a yielding %s stay inside the load bound", (kind) => {
    const end = 0.01, speed = 0.3, rolling = 0.002, radius = 0.6;
    const scene: IScene = { ground: DOME, place: [0, radius], speed: [speed, 0], end, drag: 0 };
    const material = kind === "spring" ? { compliance: 1e-6 } :
      { compliance: null, pressed: { area: 0.01, rows: [{ depth: 0.002, force: 2000 }], greatest: 0.02 } };
    const response = { friction: 0.5, restitution: 0, stated: true, ...material };
    const given = prepare(scene, 1 / 8, 0.001, { response, rolling });
    const start = Float64Array.of(0, radius, 0, 0, 0, 0, 1, speed, 0, 0, 0, 0, -speed / RADIUS);
    const flown = walkFlight(given, start, 0, end);
    const bound = boundWalk(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, String(bound));
    const state = new Float64Array(13);
    const acceleration = (angle: number, v: number) =>
      (G * Math.sin(angle) - rolling / RADIUS * (G * Math.cos(angle) - v * v / radius)) / (1 + SHARE);
    let theta = 0, v = speed;
    const h = end / 1024;
    for (let i = 1; i <= 1024; ++i) {
      const mid = v + h * acceleration(theta, v) / 2;
      v += h * acceleration(theta + h * v / (2 * radius), mid);
      theta += h * mid / radius;
      if (i % 32 !== 0) continue;
      const t = h * i;
      flown.ways.find((way) => way.end >= t)!.read(t, state);
      assert.ok(Math.hypot(state[0]! - radius * Math.sin(theta), state[1]! - radius * Math.cos(theta)) <= bound * given.distance);
      assert.ok(beside(2 * Math.atan2(state[5]!, state[6]!) + radius * theta / RADIUS) <= bound * given.angle);
    }
    // Spin at the pole isolates the torque of the disk. Invert the
    // measured pressure independently by bisection at each load.
    const outside: NonNullable<IFlightCase["outside"]> = {
      ...dragOf(0), read: (t, _state, out) => out.set([0, -t, 0, 0, 0, 0]),
      changes: { knots: [], read: (_from, to) => ({
        force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
    };
    const spinning = { ...given, outside };
    const motion = walkFlight(spinning, Float64Array.of(0, radius, 0, 0, 0, 0, 1, 0, 0, 0, 0, 4, 0), 0, end);
    const error = boundWalk(spinning, motion);
    assert.ok(error > 0 && error * given.distance <= given.near / 2, String(error));
    let angle = 4 * end;
    for (let i = 0; i < 1024; ++i) {
      const t = (i + 0.5) * h, load = G + t;
      let low = 0, high = 0.002;
      for (let j = 0; j < 52; ++j) {
        const d = (low + high) / 2;
        if (1e8 * Math.PI * d * d * (3 * RADIUS - d) / 3 < load) low = d;
        else high = d;
      }
      const depth = kind === "spring" ? load * 1e-6 : high;
      angle -= h * (end - t) * load * Math.sqrt(2 * RADIUS * depth) / (3 * SHARE * RADIUS ** 2);
    }
    motion.ways[motion.ways.length - 1]!.read(end, state);
    assert.ok(beside(2 * Math.atan2(state[4]!, state[6]!) - angle) <= error * given.angle);
  });

  test("an elastic patch brakes the spin under a growing load", (): void => {
    const end: number = 0.2;
    const compliance: number = 1e-6;
    const scene: IScene = { ground: plate(2, 1), place: [0, RADIUS], speed: [0, 0], end, drag: 0 };
    const outside: NonNullable<IFlightCase["outside"]> = {
      ...dragOf(0),
      read: (second, _state, out) => out.set([0, -second, 0, 0, 0, 0]),
      changes: {
        knots: [],
        read: (_from, to) => ({
          force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
        }),
      },
    };
    const response = { friction: 0.5, restitution: 0, stated: true, compliance };
    const given: IFlightCase = { ...prepare(scene, 1 / 4, 0.001, { response }), outside };
    const flown = walkFlight(given, Float64Array.of(0, RADIUS, 0, 0, 0, 0, 1, 0, 0, 0, 0, 4, 0), 0, end);
    const bound: number = boundWalk(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${bound}`);
    const own: Float64Array = new Float64Array(13);
    flown.ways[flown.ways.length - 1]!.read(end, own);
    const factor: number = Math.sqrt(2 * RADIUS * compliance) / (3 * SHARE * RADIUS * RADIUS);
    const power = (value: number): number => value * value * Math.sqrt(value);
    const lost: number = factor * ((power(G + end) - power(G)) / 2.5);
    const turned: number = (factor * (((G + end) * power(G + end) - G * power(G)) / 3.5 - end * power(G))) / 2.5;
    assert.ok(Math.abs(own[11]! - (4 - lost)) <= 1e-5);
    assert.ok(beside(2 * Math.atan2(own[4]!, own[6]!) - (4 * end - turned)) <= bound * given.angle);
    // In a measured layer pressure is proportional to depth. Invert its force
    // by bisection independently of the polynomial solver, then integrate the torque.
    const steep = 1e8;
    const pressed = { area: 0.01, rows: [{ depth: 0.002, force: 0.002 * steep * 0.01 }], greatest: 0.02 };
    const layered = { ...prepare(scene, 1 / 4, 0.001, { response: { ...response, compliance: null, pressed } }), outside };
    const movement = walkFlight(layered, Float64Array.of(0, RADIUS, 0, 0, 0, 0, 1, 0, 0, 0, 0, 4, 0), 0, end);
    const error = boundWalk(layered, movement);
    assert.ok(error > 0 && error * layered.distance <= layered.near / 2, `${error}`);
    let angle = 4 * end;
    const h = end / 1024;
    for (let i = 0; i < 1024; ++i) {
      const t = (i + 0.5) * h;
      let low = 0, high = 0.002;
      for (let j = 0; j < 52; ++j) {
        const depth = (low + high) / 2;
        if (steep * Math.PI * depth ** 2 * (3 * RADIUS - depth) / 3 < G + t) low = depth;
        else high = depth;
      }
      angle -= h * (end - t) * (G + t) * Math.sqrt(2 * RADIUS * high) / (3 * SHARE * RADIUS ** 2);
    }
    movement.ways[movement.ways.length - 1]!.read(end, own);
    assert.ok(beside(2 * Math.atan2(own[4]!, own[6]!) - angle) <= error * layered.angle);
  });

  test("a tie releases between steps only within a certified range of times", (): void => {
    const scene: IScene = { ground: plate(5, 1), place: [0, 5], speed: [1, 0], drag: 0, end: 0.3 };
    const time: number = 0.093;
    // Until release the pull is t N. The centre travels t + t³/6 metres horizontally.
    const length: number = time + time * time * time / 6;
    const free = dragOf(0);
    const attached: NonNullable<IFlightCase["outside"]> = {
      ...free,
      read: (second, _state, out) => out.set([second, 0, 0, 0, 0, 0]),
      changes: {
        knots: [],
        read: (_from, to) => ({
          force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
        }),
      },
      limits: [{
        type: "parts", statement: 9, over: (_at, state) => state[0]! - length,
        bound: {
          knots: [],
          most: (from, to, state, pace) => state[0]! - length + (to - from) * pace.speed,
          range: (from, to, state, pace, apart) => {
            const off: number = (to - from) * pace.speed + apart.place;
            return [state[0]! - length - off, state[0]! - length + off];
          },
        },
      }],
      release: () => free,
    };
    const given: IFlightCase = { ...prepare(scene, 1 / 2), outside: attached };
    const flown: IFlown = walk(given, scene);
    assert.equal(flown.parted.length, 1);
    assert.equal(flown.parted[0]!.statement, 9);
    assert.ok(Math.abs(flown.parted[0]!.second - time) < 0.00001);
    const bound: number = boundWalk(given, flown);
    const own: Float64Array = new Float64Array(13);
    flown.ways[flown.ways.length - 1]!.read(scene.end, own);
    const expected: number = length + (scene.end - time) * (1 + time * time / 2);
    assert.ok(Math.abs(own[0]! - expected) <= bound * given.distance);
    assert.ok(bound * given.distance <= given.near / 2, `${bound}`);
    const [limit] = attached.limits;
    const unknown = { ...attached, limits: [{ ...limit!, bound: { ...limit!.bound!, range: () => [-Infinity, Infinity] as const } }] };
    const open = { ...given, outside: unknown };
    assert.equal(boundWalk(open, walk(open, scene)), Infinity);
    const alone = { ...given, ball: null, meets: [], links: null, solids: [] };
    assert.equal(boundWalk(alone, walk(alone, scene)), bound);
    const early = { ...scene, end: time / 2 };
    const held = walk(given, early);
    assert.equal(held.parted.length, 0);
    assert.ok(boundWalk(given, held) * given.distance <= given.near / 2);
    const unsure = walk(open, early);
    assert.equal(unsure.parted.length, 0);
    assert.ok(unsure.stepped);
    assert.equal(boundWalk(open, unsure), Infinity);
  });

  test("a rebound before a tie release needs both sides of the impact window", (): void => {
    const scene: IScene = { ground: plate(3, 1), place: [0, RADIUS + G * 0.02], speed: [0, 0], end: 0.35, drag: 0, restitution: 0.8 };
    const release = 0.29;
    for (const overlap of [false, true]) {
      const reader: NonNullable<IFlightCase["outside"]> = {
        ...dragOf(0),
        read: (t, _state, out) => out.set([t, 0, 0, 0, 0, 0]),
        changes: { knots: [], read: (_from, to) => ({
          force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
        }) },
        limits: [{ type: "parts", statement: 1, over: (t) => t - release, bound: {
          knots: [], most: (_from, to) => to - release,
          range: (from, to, state) => [from - release,
            overlap && state[8]! > 0 && from <= 0.2 && to >= 0.2 ? 1 : to - release],
        } }],
        release: () => dragOf(0),
      };
      const given = { ...prepare(scene, 1 / 4), outside: reader };
      const flown = walk(given, scene);
      assert.equal(flown.touches.length, 1);
      assert.equal(flown.parted.length, 1);
      const bound = boundWalk(given, flown);
      if (overlap) assert.equal(bound, Infinity);
      else {
        assert.ok(bound > 0 && bound * given.distance <= given.near / 2, `${bound}`);
        const state = new Float64Array(13);
        flown.ways[flown.ways.length - 1]!.read(scene.end, state);
        const x = release ** 3 / 6 + (scene.end - release) * release ** 2 / 2;
        const y = RADIUS + 0.8 * G * 0.2 * 0.15 - G * 0.15 ** 2 / 2;
        assert.ok(Math.hypot(state[0]! - x, state[1]! - y) <= bound * given.distance);
      }
    }
  });

  test.each([-1, 1])("a release and rebound with overlapping windows admit either order (%i)", (side) => {
    const hit = 0.1, end = 0.15, release = hit + side * 0.00001, width = 0.00005;
    const scene: IScene = { ground: plate(3, 1), place: [0, RADIUS + G * hit ** 2 / 2], speed: [0, 0], end, drag: 0, restitution: 0.8 };
    const outside: NonNullable<IFlightCase["outside"]> = {
      ...dragOf(0), read: (t, _state, out) => out.set([t / 100, 0, 0, 0, 0, 0]),
      changes: { knots: [], read: (_from, to) => ({
        force: { terms: [to / 100, 0.01, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
      limits: [{ type: "parts", statement: 7, over: (t) => t - release, bound: {
        knots: [], most: (_from, to) => to - release,
        range: (from, to) => [from - release - width, to - release + width],
      } }],
      release: () => dragOf(0),
    };
    const given = { ...prepare(scene, 1 / 4), outside };
    const flown = walk(given, scene);
    assert.equal(flown.touches.length, 1);
    assert.equal(flown.parted.length, 1);
    assert.ok(side * (flown.parted[0]!.second - flown.touches[0]!.second) > 0);
    const bound = boundWalk(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, JSON.stringify([bound, flown.missed]));
    const state = new Float64Array(13);
    flown.ways[flown.ways.length - 1]!.read(end, state);
    for (const time of [release - width, release, release + width]) {
      const x = (time ** 3 / 6 + (end - time) * time ** 2 / 2) / 100;
      const y = RADIUS + 0.8 * G * hit * (end - hit) - G * (end - hit) ** 2 / 2;
      assert.ok(Math.hypot(state[0]! - x, state[1]! - y) <= bound * given.distance);
    }
    const limit = outside.limits[0]!;
    const unknown = { ...outside, limits: [{ ...limit, bound: { ...limit.bound!, range: () => [-Infinity, Infinity] as const } }] };
    const open = { ...given, outside: unknown };
    assert.equal(boundWalk(open, walk(open, scene)), Infinity);
  });

  test.each([0.11, 0.15])("the velocity jump at impact parts a tie in the same instant, followed to %s", (end) => {
    const hit = 0.1;
    const scene: IScene = { ground: plate(3, 1), place: [0, RADIUS + G * hit ** 2 / 2], speed: [0, 0], end, drag: 0, restitution: 0.8 };
    const outside: NonNullable<IFlightCase["outside"]> = {
      ...dragOf(0), read: (t, _state, out) => out.set([t, 0, 0, 0, 0, 0]),
      changes: { knots: [], read: (_from, to) => ({
        force: { terms: [to, 1, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
      limits: [{ type: "parts", statement: 7, over: (_t, state) => state[8]! - 0.5, bound: {
        knots: [], most: (a, b, state, pace) => state[8]! - 0.5 + (b - a) * pace.acceleration,
        range: (a, b, state, pace, apart) => {
          const width = (b - a) * pace.acceleration + apart.speed;
          return [state[8]! - 0.5 - width, state[8]! - 0.5 + width];
        },
      } }],
      release: () => dragOf(0),
    };
    const given = { ...prepare(scene, 1 / 4), outside };
    const flown = walk(given, scene);
    assert.equal(flown.touches.length, 1);
    assert.equal(flown.parted.length, 1);
    assert.equal(flown.touches[0]!.second, flown.parted[0]!.second);
    const bound = boundWalk(given, flown);
    // Isolate the window from accumulated drift. With an exact incoming
    // state the upward jump alone exceeds the 0.5 m/s release threshold.
    const joint = joinRelease(flown);
    assert.ok(joint);
    const parts = flown.ways.map((way, index) => ({ way, mark: joint.marks[index]! }));
    const index = parts.findIndex(({ mark }) => mark.event?.type === "touch");
    assert.ok(index > 0);
    const incoming = parts[index - 1]!.way;
    const outgoing = parts[index]!.way;
    const exact = { place: 0, turn: 0, speed: 0, turning: 0, energy: 0 };
    const window = boundCrossing(given, parts.slice(0, index), parts.slice(index), parts[0]!.way.start, exact, []);
    // A micrometre of incoming uncertainty reaches past the few clock
    // ticks in the final arc. The earlier law must cover that window.
    const drift = { ...exact, place: 1e-6 };
    const requested: number[] = [];
    assert.equal(boundCrossing(given, parts.slice(0, index), parts.slice(index), incoming.start, drift, [],
      (from) => requested.push(from)), null);
    assert.equal(requested.length, 1);
    assert.ok(requested[0]! < incoming.start && requested[0]! > parts[0]!.way.start);
    const extended = boundCrossing(given, parts.slice(0, index), parts.slice(index), parts[0]!.way.start, drift, []);
    assert.ok(extended && extended.until > outgoing.start);
    const before = joint.released(incoming, incoming.end, exact);
    const after = joint.released(outgoing, outgoing.start, exact);
    const detail = JSON.stringify({ bound: String(bound), before, after, window: window?.until ?? null,
      incoming: [incoming.start, incoming.end], outgoing: [outgoing.start, outgoing.end], missed: flown.missed });
    assert.equal(before, false, detail);
    assert.equal(after, true, detail);
    assert.ok(window && window.until >= outgoing.start, detail);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, detail);
    const state = new Float64Array(13);
    flown.ways[flown.ways.length - 1]!.read(end, state);
    const x = hit ** 3 / 6 + (end - hit) * hit ** 2 / 2;
    const y = RADIUS + 0.8 * G * hit * (end - hit) - G * (end - hit) ** 2 / 2;
    assert.ok(Math.hypot(state[0]! - x, state[1]! - y) <= bound * given.distance);
  });

  test("an impact across a force jump still precedes a separate release", (): void => {
    const scene: IScene = { ground: plate(3, 1), place: [0, RADIUS + G * 0.02], speed: [0, 0], end: 0.35, drag: 0, restitution: 0.8 };
    const cut = 0.2, release = 0.29;
    let divided = false;
    const outside: NonNullable<IFlightCase["outside"]> = {
      ...dragOf(0), jumps: [cut],
      read: (t, _state, out) => out.set([t + (t >= cut ? 1 : 0), 0, 0, 0, 0, 0]),
      changes: { knots: [cut], read: (from, to) => {
        assert.ok(from >= cut || to < cut);
        if (from < cut && cut - from < 0.0001 && cut - to < 1e-12) divided = true;
        return { force: { terms: [to + (from >= cut ? 1 : 0), 1, 0], rest: 0 },
          moment: { terms: [0, 0, 0], rest: 0 } };
      } },
      varies: { knots: [cut], read: (from, to) => {
        assert.ok(from >= cut || to <= cut);
        return { force: 0, moment: 0, driving: { force: 0, moment: 0 } };
      } },
      limits: [{ type: "parts", statement: 1, over: (t) => t - release, bound: {
        knots: [], most: (_from, to) => to - release, range: (from, to) => [from - release, to - release],
      } }],
      release: () => dragOf(0),
    };
    const given = { ...prepare(scene, 1 / 4), outside };
    const flown = walk(given, scene);
    assert.equal(flown.touches.length, 1);
    assert.equal(flown.parted.length, 1);
    divided = false;
    const bound = boundWalk(given, flown);
    assert.ok(bound > 0 && bound * given.distance <= given.near / 2, String(bound));
    assert.ok(divided);
    const state = new Float64Array(13);
    flown.ways[flown.ways.length - 1]!.read(scene.end, state);
    const x = release ** 3 / 6 + (release - cut) ** 2 / 2 + (scene.end - release) * (release ** 2 / 2 + release - cut);
    const y = RADIUS + 0.8 * G * cut * 0.15 - G * 0.15 ** 2 / 2;
    assert.ok(Math.hypot(state[0]! - x, state[1]! - y) <= bound * given.distance);
  });

  test.each(["early", "late"])("the %s release window follows a knot of the other law", (side) => {
    const scene: IScene = { ground: plate(5, 1), place: [0, 5], speed: [1, 0], drag: 0, end: 0.2 };
    const time = 0.093, width = 0.000005, change = time + (side === "early" ? -1 : 1) * width / 2;
    const cut = 0.030123;
    type Reader = NonNullable<IFlightCase["outside"]>;
    for (const uncertain of [false, true]) {
      let otherSide = false, atKnot = false;
      const competing: Reader["limits"][number] = {
        type: "parts", statement: 1, over: () => -1,
        bound: {
          knots: [cut], most: () => -1, range: (from, to) => {
            if (from === cut) atKnot = true;
            if (from < cut && to > cut) return [-Infinity, Infinity];
            return [-1, uncertain && from <= time && to >= time ? 1 : -1];
          },
        },
      };
      const law = (attached: boolean): Reader => {
        // On the actual path the pull is t before release and zero after it.
        // On a possible earlier or later release the other law can differ.
        const changes = attached === (side === "late");
        const knots = changes ? [change] : [];
        const extra = (at: number) => changes && (attached ? at >= change : at < change) ? 1 : 0;
        return {
          ...dragOf(0), jumps: knots,
          read: (t, _state, out) => out.set([(attached ? t : 0) + extra(t), 0, 0, 0, 0, 0]),
          changes: { knots, read: (from, to) => {
            assert.ok(!changes || from >= change || to < change);
            if (extra(from)) otherSide = true;
            return {
              force: { terms: [(attached ? to : 0) + extra(from), attached ? 1 : 0, 0], rest: 0 },
              moment: { terms: [0, 0, 0], rest: 0 },
            };
          } },
          limits: attached ? [competing, {
            type: "parts", statement: 2, over: (t) => t - time,
            bound: {
              knots: [], most: (_from, to) => to - time,
              range: (from, to) => [from - time - width, to - time + width],
            },
          }] : [competing],
          release: () => law(false),
        };
      };
      const given = { ...prepare(scene, 1 / 4), outside: law(true) };
      const flown = walk(given, scene);
      assert.deepEqual(flown.parted.map(({ statement }) => statement), [2]);
      const bound = boundWalk(given, flown);
      assert.ok(atKnot);
      if (uncertain) assert.equal(bound, Infinity);
      else {
        assert.ok(otherSide);
        assert.ok(bound > 0 && bound * given.distance <= given.near / 2, String(bound));
        const state = new Float64Array(13);
        flown.ways[flown.ways.length - 1]!.read(scene.end, state);
        const x = scene.end + time * time * (time / 6 + (scene.end - time) / 2);
        assert.ok(Math.abs(state[0]! - x) <= bound * given.distance);
      }
    }
  });

  test.each([0, 0.00001])("two competing releases enclose both orders at separation %s", (separation) => {
    const scene: IScene = { ground: plate(5, 1), place: [0, 3], speed: [1, 0], drag: 0, end: 0.12 };
    const times = [0.093, 0.093 + separation], width = 0.00002;
    type Reader = NonNullable<IFlightCase["outside"]>;
    const seen = new Set<number>();
    const tie = (mask: number, unknown: boolean): Reader => {
      const scale = ((mask & 1) - (mask & 2)) / 100;
      return {
        ...dragOf(0), read: (t, _state, out) => out.set([scale * t, 0, 0, 0, 0, 0]),
        changes: { knots: [], read: (_from, to) => {
          seen.add(mask);
          return { force: { terms: [Math.abs(scale) * to, Math.abs(scale), 0], rest: 0 },
            moment: { terms: [0, 0, 0], rest: 0 } };
        } },
        limits: [0, 1].filter((id) => mask & (1 << id)).map((id): Reader["limits"][number] => ({
          type: "parts", statement: id, over: (t) => t - times[id]!,
          bound: { knots: [], most: (_a, b) => b - times[id]!,
            range: (a, b) => [unknown && mask === 1 ? -Infinity : a - times[id]! - width, b - times[id]! + width] },
        })),
        release: (id) => tie(mask & ~(1 << id), unknown),
      };
    };
    for (const unknown of [false, true]) {
      const given = { ...prepare(scene, 1 / 4), outside: tie(3, unknown) };
      const flown = walk(given, scene);
      assert.equal(flown.parted.length, 2);
      seen.clear();
      const bound = boundWalk(given, flown);
      if (unknown) {
        assert.equal(bound, Infinity);
        continue;
      }
      assert.equal(seen.size, 4);
      assert.ok(bound > 0 && bound * given.distance <= given.near / 2, String(bound));
      const state = new Float64Array(13);
      flown.ways[flown.ways.length - 1]!.read(scene.end, state);
      const shift = (t: number) => (t ** 3 / 6 + (scene.end - t) * t ** 2 / 2) / 100;
      for (const sign of [-1, 1]) {
        const x = scene.end + shift(times[0]! + sign * width) - 2 * shift(times[1]! - sign * width);
        assert.ok(Math.abs(state[0]! - x) <= bound * given.distance);
      }
    }
  });

  test.each([3, 4, 5])("%i overlapping ties count remaining sets once per preparation", (count) => {
    const scene: IScene = { ground: plate(5, 1), place: [0, 3], speed: [1, 0], drag: 0, end: 0.12 };
    const time = 0.093, width = 0.00002, scale = 0.001;
    type Reader = NonNullable<IFlightCase["outside"]>;
    const seen = new Set<number>();
    let builds = 0;
    const tie = (mask: number, unknown: boolean): Reader => {
      ++builds;
      return {
        ...dragOf(0), read: (t, _state, out) => out.set([scale * mask * t, 0, 0, 0, 0, 0]),
        changes: { knots: [], read: (_from, to) => {
          seen.add(mask);
          return { force: { terms: [scale * mask * to, scale * mask, 0], rest: 0 },
            moment: { terms: [0, 0, 0], rest: 0 } };
        } },
        limits: Array.from({ length: count }, (_, i) => i).filter((id) => mask & (1 << id)).map((id): Reader["limits"][number] => ({
          type: "parts", statement: id, over: (t) => t - time,
          bound: { knots: [], most: (_a, b) => b - time,
            range: (a, b) => [unknown && mask === 1 ? -Infinity : a - time - width, b - time + width] },
        })),
        release: (id) => tie(mask & ~(1 << id), unknown),
      };
    };
    const sets = 1 << count;
    for (const unknown of [false, true]) {
      const given = { ...prepare(scene, 1 / 4), outside: tie(sets - 1, unknown) };
      const flown = walk(given, scene);
      assert.equal(flown.parted.length, count);
      seen.clear();
      builds = 0;
      const bound = boundWalk(given, flown);
      if (count > 4 || unknown) assert.equal(bound, Infinity);
      else {
        assert.equal(seen.size, sets);
        assert.ok(bound > 0 && bound * given.distance <= given.near / 2, String(bound));
        const state = new Float64Array(13);
        flown.ways[flown.ways.length - 1]!.read(scene.end, state);
        // Positive contributions make the earliest and latest releases the extrema.
        for (const t of [time - width, time + width]) {
          const x = scene.end + scale * (sets - 1) * t * t * (scene.end / 2 - t / 3);
          assert.ok(Math.abs(state[0]! - x) <= bound * given.distance);
        }
      }
      assert.equal(builds, count > 4 ? 0 : sets - 2);
    }
  });

  test("separated tie releases carry the error while overlapping windows stay open", (): void => {
    const scene: IScene = { ground: plate(5, 1), place: [0, 5], speed: [1, 0], drag: 0, end: 0.3 };
    type Reader = NonNullable<IFlightCase["outside"]>;
    const times = [0.073, 0.193];
    const tie = (active: readonly number[], width: number): Reader => ({
      ...dragOf(0),
      read: (second, _state, out) => out.set([active.length * second, 0, 0, 0, 0, 0]),
      changes: { knots: [], read: (_from, to) => ({
        force: { terms: [active.length * to, active.length, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }) },
      limits: active.map((statement): Reader["limits"][number] => ({
        type: "parts", statement, over: (at) => at - times[statement]!,
        bound: {
          knots: [], most: (_from, to) => to - times[statement]!,
          range: (from, to) => [from - times[statement]! - width, to - times[statement]! + width],
        },
      })),
      release: (id) => tie(active.filter((statement) => statement !== id), width),
    });
    for (const width of [0, 0.15]) {
      const given = { ...prepare(scene, 1 / 4), outside: tie([0, 1], width) };
      const flown = walk(given, scene);
      assert.deepEqual(flown.parted.map(({ statement }) => statement), [0, 1]);
      for (const part of flown.parted) assert.ok(Math.abs(part.second - times[part.statement]!) < 1e-7);
      const bound = boundWalk(given, flown);
      if (width > 0) assert.equal(bound, Infinity);
      else {
        const state = new Float64Array(13);
        flown.ways[flown.ways.length - 1]!.read(scene.end, state);
        const x = times.reduce((sum, t) => sum + t ** 3 / 6 + (scene.end - t) * t ** 2 / 2, scene.end);
        assert.ok(Math.abs(state[0]! - x) <= bound * given.distance && bound * given.distance <= given.near / 2, `${bound}`);
      }
    }
  });

  test("a touch that closes more slowly than its error is not proved", (): void => {
    const scene: IScene = touches[0]![1];
    const given: IFlightCase = prepare(scene, 1);
    const flown: IFlown = walk(given, scene);
    const index: number = flown.marks.findIndex(({ event }) => event?.type === "touch");
    const { event } = flown.marks[index]!;
    assert.ok(event?.type === "touch");
    // Under a normal that stands across the way there, the same touch closes with a few nanometres per second.
    const own: Float64Array = new Float64Array(13);
    flown.ways[index - 1]!.read(event.touch.second, own, "left");
    const size: number = Math.hypot(own[7]!, own[8]!);
    const [a, b]: Pair = [-own[8]! / size - 1e-9 * (own[7]! / size), own[7]! / size - 1e-9 * (own[8]! / size)];
    const marks: IFlown["marks"] = flown.marks.map((mark, k) =>
      (k === index ? { ...mark, event: { type: "touch", touch: { ...event.touch, normal: [a, b, 0] } } } : mark));
    assert.equal(boundWalk(given, { ...flown, marks }), Infinity);
  });

  test("a missed wall must lie beyond the drift of the computed flight", (): void => {
    const scene: IScene = { ground: plate(2, 1), place: [0, 3], speed: [2, 0], drag: 0.2, end: 0.2 };
    const given = prepare(scene, 1);
    const flight = walk(given, scene);
    const own: Float64Array = new Float64Array(13);
    flight.ways[flight.ways.length - 1]!.read(scene.end, own);
    // The left face of the plate is just beyond the ball at its greatest x.
    for (const gap of [1e-8, 0.01]) {
      const wall = prepare(scene, 1, 0.001, { place: curve("place", [own[0]! + RADIUS + 2 + gap, 3.5, 0]) });
      const flown = walk(wall, scene);
      assert.equal(flown.touches.length, 0);
      if (gap < wall.distance) {
        assert.ok(flown.stepped);
        assert.equal(boundWalk(wall, flown), Infinity);
      } else assert.equal(boundWalk(wall, flown), boundWalk(given, flight));
    }
  });

  test("a missed wall must also clear the corners of a turning box", (): void => {
    const scene: IScene = { ground: plate(2, 1), place: [0, 3], speed: [2, 0], drag: 0.2, end: 0.2 };
    const cube: IAutoMovieRigSolid = {
      kind: "box", id: "cube", material: "wood", halfExtents: { x: RADIUS, y: RADIUS, z: RADIUS },
      transform: { position: ZERO, rotation: STILL },
    };
    // At the last second the box has turned by 0.2 rad. The rightmost corner is still advancing.
    const run = (wall: IFlightCase): IFlown =>
      walkFlight(wall, Float64Array.of(0, 3, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 1), 0, scene.end);
    const end = new Float64Array(13);
    const free = run(prepare(scene, 1, 0.001, {}, cube));
    free.ways[free.ways.length - 1]!.read(scene.end, end);
    const corner: number = end[0]! + RADIUS * (Math.cos(scene.end) + Math.sin(scene.end));
    for (const gap of [1e-8, 0.0006, 0.01]) {
      const wall = prepare(scene, 1, 0.001, { place: curve("place", [corner + 2 + gap, 3.5, 0]) }, cube);
      const flown = run(wall);
      assert.equal(flown.touches.length, 0);
      const bound: number = boundWalk(wall, flown);
      if (gap < wall.distance) {
        assert.ok(flown.stepped);
        assert.equal(bound, Infinity);
      } else {
        assert.ok(bound > 0 && bound * wall.distance < gap);
        if (gap < wall.near) {
          assert.ok(flown.stepped);
          const outside = wall.outside!;
          const changes = outside.changes!;
          let reads: number = 0;
          const counted: IFlightCase = {
            ...wall, outside: { ...outside, changes: { ...changes, read: (...args) => {
              ++reads;
              return changes.read(...args);
            } } },
          };
          const keep = (known: number | null): IFlown =>
            keepSteps(counted, flown, wall.report.open(), () => assert.fail("Repeated the walk"), known).flight;
          assert.equal(keep(bound), flown);
          assert.equal(reads, 0);
          assert.equal(keep(null), flown);
          assert.ok(reads > 0);
          // A clearance that covers the root alone does not cover the swept corner.
          const missed: number = bound * (wall.distance + 0.5 * RADIUS * wall.angle);
          assert.equal(boundWalk(wall, { ...flown, missed }), Infinity);
        }
      }
    }
  });
});

describe("boundTilt", (): void => {
  const places: readonly (readonly [string, IGround, Pair])[] = [
    ["a round top", DOME, [0.36, 0.48]], ["an edge", plate(1, 1), [1.06, 0.08]],
  ];

  test.each(places)("two places near %s have normals within the bound", (_name, ground, centre) => {
    const given: IFlightCase = prepare({ ground, place: [0, 1], speed: [0, 0], drag: 0, end: 1 }, 1);
    const normalOf = (place: Pair): Pair => {
      const [x, y]: Pair = ground.nearest(place);
      const away: number = Math.hypot(place[0] - x, place[1] - y);
      return [(place[0] - x) / away, (place[1] - y) / away];
    };
    const [a, b]: Pair = normalOf(centre);
    for (const reach of [0.0001, 0.01]) {
      const bound: number = boundTilt(given, 0, 0, [...centre, 0], [a, b, 0], reach, 1e-9);
      let widest: number = 0;
      for (let k: number = 0; k < 64; ++k) {
        const [c, d]: Pair = normalOf([centre[0] + reach * Math.cos((Math.PI * k) / 32), centre[1] + reach * Math.sin((Math.PI * k) / 32)]);
        widest = Math.max(widest, Math.hypot(c - a, d - b));
      }
      assert.ok(widest <= bound && widest > bound / 10, `${widest} ${bound}`);
    }
    assert.equal(boundTilt(given, 0, 0, [...centre, 0], [a, b, 0], RADIUS, 0), Infinity);
  });

  test("the normal of a flat face stays up to its edge", (): void => {
    const given: IFlightCase = prepare({ ground: plate(1, 1), place: [0, 1], speed: [0, 0], drag: 0, end: 1 }, 1);
    const tilt = (x: number, z: number): number => boundTilt(given, 0, 0, [x, RADIUS, z], [0, 1, 0], 0.01, 0);
    for (const [x, z] of [[0, 0], [0.985, 0], [0, -0.985]] as const) assert.ok(tilt(x, z) < 1e-7, `${tilt(x, z)}`);
    // Within a centimetre of these places the edge turns it by a twentieth.
    for (const [x, z] of [[0.995, 0], [0, -0.995]] as const) assert.ok(tilt(x, z) > 0.05, `${tilt(x, z)}`);
  });
});
