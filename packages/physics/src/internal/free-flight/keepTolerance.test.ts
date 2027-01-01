import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightEstimate } from "./IFlightEstimate";
import type { IFlightWay } from "./IFlightWay";
import type { IFlown } from "./IFlown";
import { aimFlight } from "./aimFlight";
import { boundDepth } from "./boundDepth";
import { boundDrift } from "./boundDrift";
import { fallFreely } from "./fallFreely";
import { keepSteps } from "./keepSteps";
import { keepTolerance } from "./keepTolerance";
import { keepsForces } from "./keepsForces";
import { prepareArc } from "./prepareArc";
import { tellEstimate } from "./tellEstimate";

const G: number = 9.81;
/** A body of 1 kg whose centre of mass lies `lever` metres along X from the root. */
const bodyOf = (lever: number = 0, inertia: readonly [number, number, number] = [0.01, 0.01, 0.01]): IFlightCase["body"] => ({
  firm: true, stands: () => true, read: (_second, out): void => out.set([lever, 0, 0, 0, 0, 0, ...inertia, 0, 0, 0, 0, 0, 0]),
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
const prepare = (outside: IFlightCase["outside"], change: Partial<IFlightCase> = {}): IFlightCase => ({
  report: createFindingReport("steps"), number: 0, body: bodyOf(), mass: 1, need: () => {}, ball: null, thick: 0.1, equal: true,
  gravity: { x: 0, y: -G, z: 0 }, outside, solids: [], meets: [], links: null, surfaces: () => null,
  distance: 0.0001, angle: 0.001, near: 0.001, close: 0.01, ...change,
});
/** What stands at the origin. */
const PLACE: IAutoMovieStagedCurve = { kind: "place", width: 3, times: Float64Array.of(0, 10), coefficients: new Float64Array(12) };
const ATTITUDE: IAutoMovieStagedCurve = {
  kind: "attitude", width: 4, times: Float64Array.of(0, 10), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
};
const REST: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);

describe("boundDrift", (): void => {
  test("a bounded change without derivatives encloses a kink between readings", (): void => {
    const end = 0.01;
    const amplitude = 0.2;
    // Force grows linearly from zero to its maximum at half time and returns to zero.
    const outside: NonNullable<IFlightCase["outside"]> = {
      ...dragOf(0),
      read: (second, _state, out) => out.set([amplitude * (1 - Math.abs(1 - 2 * second / end)), 0, 0, 0, 0, 0]),
      changes: {
        knots: [], read: () => ({ force: { terms: [amplitude], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 } }),
      },
    };
    const given = prepare(outside);
    const ways = fallFreely(given, REST, 0, end);
    const state = new Float64Array(13);
    ways[ways.length - 1]!.read(end, state);
    const error: number = Math.abs(state[0]! - amplitude * end * end / 4);
    const bound: number = boundDrift(given, ways);
    assert.ok(error > 0 && error <= bound * given.distance && bound * given.distance < given.near / 2);
    const unknown = { ...outside, changes: { knots: [], read: () => ({
      force: { terms: [Infinity], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
    }) } };
    assert.equal(boundDrift(prepare(unknown), ways), Infinity);
  });

  test.each([0.2, 2, 20])("the true fall under a drag of %f kg/s lies within the bound, which falls with the step", (k) => {
    const bounds: number[] = [];
    for (const fineness of [1, 1 / 4]) {
      const given = prepare(dragOf(k), { fineness });
      const ways: readonly IFlightWay[] = fallFreely(given, REST, 0, 1);
      const own: Float64Array = new Float64Array(13);
      ways[ways.length - 1]!.read(1, own);
      const missed: number = Math.abs(own[1]! + (G / k) * (1 - (1 - Math.exp(-k)) / k));
      const bound: number = boundDrift(given, ways);
      assert.ok(missed <= bound * given.distance, `${missed} is beyond ${bound * given.distance}`);
      bounds.push(bound);
    }
    assert.ok(bounds[1]! < bounds[0]! / 4, `${bounds}`);
  });

  test("a stiff loss does not let the bound grow without end", (): void => {
    // Without the loss the error could grow by exp(1000).
    const given = prepare(dragOf(1_000));
    const bound: number = boundDrift(given, fallFreely(given, REST, 0, 1));
    assert.ok(bound < 1e6, `${bound}`);
  });

  test("nothing is proved where a bound is missing", (): void => {
    const drag = dragOf(2);
    const ways: readonly IFlightWay[] = fallFreely(prepare(drag), REST, 0, 0.1);
    assert.ok(boundDrift(prepare(drag), ways) < Infinity);
    const { changes: _changes, ...followed } = drag;
    const { varies: _varies, ...compared } = drag;
    // The last one moves inside, and nothing tells how.
    for (const given of [prepare(followed), prepare(compared), prepare(drag, { body: { ...bodyOf(), stands: () => false } })])
      assert.equal(boundDrift(given, ways), Infinity);
    const { pace: _pace, ...bare } = ways[0]!;
    assert.equal(boundDrift(prepare(drag), [bare]), Infinity);
    assert.equal(boundDrift(prepare(null), ways), 0);
  });

  test("a moment is bounded for each inertia, and more closely where all are the same", (): void => {
    const drag = dragOf(2);
    const twisted: NonNullable<IFlightCase["outside"]> = {
      ...drag,
      changes: {
        knots: [],
        read: (...args) => ({ ...drag.changes!.read(...args), moment: { terms: [0.001, 0, 0], rest: 0 } }),
      },
      read: (second, state, out): void => {
        drag.read(second, state, out);
        out[5] = 0.001;
      },
    };
    const bound = (inertia?: readonly [number, number, number]): number => {
      // The place counts for so little that the turning decides.
      const given: IFlightCase = prepare(twisted, { body: bodyOf(0, inertia), distance: 1 });
      return boundDrift(given, fallFreely(given, Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 3, 0, 0), 0, 0.1));
    };
    const [even, uneven]: readonly [number, number] = [bound(), bound([0.005, 0.02, 0.01])];
    assert.ok(even < uneven && uneven < Infinity, `${even} ${uneven}`);
  });

  test("a push between two steps counts by how far it can differ", (): void => {
    const drag = dragOf(0.2);
    const pushed = (varies?: (place: number) => number): NonNullable<IFlightCase["outside"]> => ({
      ...drag, jumps: [0.05],
      pushes: [{
        second: 0.05, statement: 1, read: (_state, out): void => out.set([1, 0, 0, 0, 0, 0]),
        ...(varies && { varies: (_state, { place }) => ({ force: varies(place), moment: 0 }) }),
      }],
    });
    const bound = (outside: NonNullable<IFlightCase["outside"]>): number =>
      boundDrift(prepare(outside), fallFreely(prepare(outside), REST, 0, 0.1));
    const same: number = bound(pushed(() => 0));
    assert.ok(same < Infinity);
    assert.ok(bound(pushed((place) => 1_000 * place)) > same);
    assert.equal(bound(pushed()), Infinity);
  });
});

test("the last deferred projection uses the odd phase of a two-cycle", () => {
  // At half the range gravity gives y = T². The moving place has y(0) = y(1) = 1
  // and y(1/2) = 4. Its transverse offset rules out accepting either projection.
  const via = { ...PLACE, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(1, 0, 0, 0, 1, 12, -12, 0, 0.125, 0, 0, 0) };
  const end = { ...PLACE, coefficients: Float64Array.of(2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) };
  for (const limit of [3, 2, 3]) {
    let renewals = 0;
    let attempts = 0;
    const given = prepare(null, { gravity: { x: 0, y: -8, z: 0 }, work: {
      debit(resource) {
        if (resource === "attempts") ++attempts;
        if (resource === "renewals" && ++renewals > limit) throw new Error("projection renewal");
      },
      reserve: () => () => {},
    } });
    const run = () => aimFlight(given, {
      place: { x: 0, y: 0, z: 0 }, attitude: { x: 0, y: 0, z: 0, w: 1 }, velocity: null, turning: null,
    }, [
      { type: "place", statement: 1, second: null, at: via },
      { type: "place", statement: 2, second: null, at: end },
    ], 0);
    if (limit === 2) assert.throws(run, /projection renewal/);
    else {
      const shot = run();
      assert.ok(shot.time && "projected" in shot.time);
      assert.deepEqual(shot.time.projected, [2, 1]);
      assert.equal(shot.arrival, Math.sqrt(0.5));
      assert.deepEqual([...given.report.left], [1]);
    }
    assert.deepEqual([attempts, renewals], [4, 3]);
  }
});
describe("keepsForces", (): void => {
  const way: IFlightWay = prepareArc({ state: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0), start: 0, end: 1, pull: [0, -G, 0], twist: [0, 0, 0] });
  const spun: IFlightWay = prepareArc({ state: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 2), start: 0, end: 1, pull: [0, -G, 0], twist: [0, 0, 0] });
  /** A force that acts from a second on, and is constant but for a rate or a kink. */
  const force = (size: number, rate: number = 0, rest: number = 0, since: number = 0): NonNullable<IFlightCase["outside"]> => ({
    ...dragOf(0),
    changes: {
      knots: since > 0 ? [since] : [],
      read: (from) => ({
        force: from >= since ? { terms: [size, rate, 0], rest } : { terms: [0, 0, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 },
      }),
    },
  });

  test("a constant force is proved, and a rate, a kink or a missing bound is not", (): void => {
    assert.equal(keepsForces(prepare(null), way), true);
    assert.equal(keepsForces(prepare(force(5)), way), true);
    assert.equal(keepsForces(prepare(force(5, 1e-9)), way), false);
    assert.equal(keepsForces(prepare(force(5, 0, 1e-9)), way), false);
    const { changes: _changes, ...unknown } = force(5);
    assert.equal(keepsForces(prepare(unknown), way), false);
    // Each part between two knots is asked, also the last one.
    assert.equal(keepsForces(prepare(force(5, 1, 0, 0.5)), way), false);
  });

  test("a constant force beside the centre of mass turns with the body", (): void => {
    assert.equal(keepsForces(prepare(force(5), { body: bodyOf(0.1) }), way), true);
    assert.equal(keepsForces(prepare(force(5), { body: bodyOf(0.1) }), spun), false);
    assert.equal(keepsForces(prepare(force(5)), spun), true);
    assert.equal(keepsForces(prepare(force(0), { body: { ...bodyOf(0.1), stands: () => false } }), spun), true);
  });
});

describe("What is only estimated of a flight", (): void => {
  const told = ({ report }: Pick<IFlightCase, "report">): readonly string[] =>
    report.findings.map(({ kind, severity }) => `${kind} ${severity}`);

  test("an estimate that is met warns once, and one that is not is an error alone", (): void => {
    const estimate = (type: IFlightEstimate["type"], left: number): IFlightEstimate => ({ type, left, fineness: 1 });
    const kinds = (...estimates: readonly (IFlightEstimate | null)[]): readonly string[] => {
      const report = createFindingReport("estimate");
      for (const one of estimates) tellEstimate(report, 0, one);
      return told({ report });
    };
    assert.deepEqual(kinds(null), []);
    assert.deepEqual(kinds(estimate("drift", 0), estimate("steps", 1)), ["undecided warning"]);
    assert.deepEqual(kinds(estimate("drift", 1.5), estimate("steps", 0.5), estimate("drift", 2)), ["undecided error"]);
    assert.deepEqual(kinds(estimate("steps", Infinity)), ["undecided error"]);
  });

  test("a trial that drifts too far leaves no finding, and the kept flight comes with its estimate", (): void => {
    const { changes: _changes, varies: _varies, ...unknown } = dragOf(2);
    const given = prepare(unknown, { distance: 1e-7, near: 1e-6 });
    const tried: number[] = [];
    const { given: own, estimate } = keepTolerance(
      given,
      (one) => {
        tried.push(one.fineness ?? 1);
        if (tried.length === 1) one.report.tell("undecided", 0, "a kept flight", "Only the first trial tells this.", "None.");
        return fallFreely(one, REST, 0, 0.2);
      },
      // The axis of its turning stays.
      (ways) => ({ state: REST, sway: [0, 0, 0], ways }),
    );
    assert.equal(tried.length, 2);
    assert.ok(tried[1]! < 1);
    assert.equal(own.fineness, tried[1]);
    assert.equal(estimate?.type, "drift");
    assert.deepEqual(told(given), []);
    for (const limit of [0, 1]) {
      const sizes: number[] = [];
      let renewals = 0;
      const observed = prepare(unknown, {
        distance: 1e-7, near: 1e-6,
        work: {
          debit(resource) {
            if (resource === "renewals" && ++renewals > limit) throw new Error("drift renewal");
          },
          reserve: () => () => {},
        },
      });
      const run = () => keepTolerance(observed, (trial) => {
        sizes.push(trial.fineness ?? 1);
        return fallFreely(trial, REST, 0, 0.2);
      }, (ways) => ({ state: REST, sway: [0, 0, 0], ways }));
      if (limit === 0) assert.throws(run, /drift renewal/);
      else assert.deepEqual(run().estimate, estimate);
      assert.deepEqual(sizes, tried.slice(0, limit + 1));
      assert.equal(renewals, 1);
      assert.deepEqual(told(observed), []);
    }
  });

  test("a walk of formulas keeps what it told, and one that is walked again tells the estimate of the last alone", (): void => {
    const way: IFlightWay = prepareArc({ state: REST, start: 0, end: 1, pull: [0, 0, 0], twist: [0, 0, 0] });
    const flown = (stepped: boolean, deep: number = 0): IFlown => ({
      move: { place: PLACE, attitude: ATTITUDE }, stretches: [], touches: [], exits: [], parted: [], stopped: null,
      ways: [way], free: [], end: 1, stepped, marks: [], first: stepped ? 0 : -1, deep,
    });
    const run = (first: IFlown, next: (count: number) => IFlown): { readonly kinds: readonly string[]; readonly walks: number } => {
      const given = prepare(null);
      const own = given.report.open();
      own.tell("undecided", 0, "a kept walk", "Only the first walk tells this.", "None.");
      let walks: number = 0;
      keepSteps(given, first, own, (one) => {
        one.report.tell("missing", 0, "a kept walk", `Walk ${++walks} tells this.`, "None.");
        return next(walks);
      });
      return { kinds: told(given), walks };
    };
    for (const limit of [1, 2]) {
      const sizes: number[] = [];
      let renewals = 0;
      const given = prepare(null, { work: {
        debit(resource) {
          if (resource === "renewals" && ++renewals > limit) throw new Error("walk renewal");
        },
        reserve: () => () => {},
      } });
      const step = () => keepSteps(given, flown(true), given.report.open(), (trial) => {
        sizes.push(trial.fineness!);
        return flown(true, 0.004);
      });
      if (limit === 1) {
        assert.throws(step, /walk renewal/);
        assert.deepEqual(told(given), []);
      } else {
        step();
        assert.deepEqual(told(given), ["undecided error"]);
      }
      assert.equal(renewals, 2);
      assert.deepEqual(sizes, [0.5, 0.225].slice(0, limit));
    }
    assert.deepEqual(run(flown(false), () => flown(true)), { kinds: ["undecided error"], walks: 0 });
    assert.deepEqual(run(flown(true), () => flown(true)), { kinds: ["missing warning", "undecided warning"], walks: 1 });
    // Both walks agree at the ends of their steps, but the steps cut a convex solid by more than counts as met.
    assert.deepEqual(run(flown(true), (count) => flown(true, count === 1 ? 0.004 : 0.0005)), { kinds: ["missing warning", "undecided warning"], walks: 2 });
    assert.deepEqual(run(flown(true), () => flown(true, 0.004)), { kinds: ["missing warning", "undecided error"], walks: 2 });
  });
});

describe("boundDepth", (): void => {
  const [RADIUS, DOME]: readonly [number, number] = [0.05, 0.5];
  const given: Pick<IFlightCase, "solids" | "ball" | "near"> = {
    ball: RADIUS, near: 0.001,
    solids: [{
      body: 1, link: 0, keeps: true, rolling: 0, resists: null, response: "sticks", place: PLACE, attitude: ATTITUDE,
      solid: { kind: "sphere", id: "dome", material: "stone", radius: DOME, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    }],
  };

  test.each([0.001, 0.02, 0.1])("a straight step over a round top is no deeper than the bound, at %f radians to each side", (angle) => {
    const reach: number = DOME + RADIUS;
    const [x, y]: readonly [number, number] = [reach * Math.sin(angle), reach * Math.cos(angle)];
    const way: IFlightWay = prepareArc({ state: Float64Array.of(-x, y, 0, 0, 0, 0, 1, 2 * x, 0, 0, 0, 0, 0), start: 0, end: 1, pull: [0, 0, 0], twist: [0, 0, 0] });
    const bound: number = boundDepth(given, 0, way, { normal: [-Math.sin(angle), Math.cos(angle), 0], gap: 0 }, [Math.sin(angle), Math.cos(angle), 0]);
    // Its middle is the deepest place.
    const deep: number = reach - y;
    assert.ok(bound >= deep, `${bound} is below ${deep}`);
    assert.ok(bound <= 2.1 * deep + 1e-12, `${bound} is far above ${deep}`);
  });

  test("a step along one face is no deeper than its gap at the begin", (): void => {
    const way: IFlightWay = prepareArc({ state: Float64Array.of(0, DOME + RADIUS, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0), start: 0, end: 1, pull: [0, 0, 0], twist: [0, 0, 0] });
    assert.ok(boundDepth(given, 0, way, { normal: [0, 1, 0], gap: 0 }, [0, 1, 0]) <= 1e-12);
    const { pace: _pace, ...bare } = way;
    assert.equal(boundDepth(given, 0, bare, { normal: [0, 1, 0], gap: 0 }, [0, 1, 0]), Infinity);
  });
});
