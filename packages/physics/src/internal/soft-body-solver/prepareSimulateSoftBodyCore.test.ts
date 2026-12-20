import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStepHistory } from "../step-history/IStepHistory";
import { softPanel } from "../test/engine/softPanel";
import { XPBD_SOFT_COIL_RADIUS, XPBD_SOFT_COIL_TURNS, xpbdSoftCoil, xpbdSoftCord } from "../test/engine/xpbdSoftCord";
import { prepareSimulateSoftBodyCore } from "./prepareSimulateSoftBodyCore";

/** Two free particles one metre apart, falling under gravity. */
function pair(): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "pair",
    units: "meter",
    lattice: { columns: 2, rows: 1 },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: -9.8, z: 0 },
      drag: 0,
      iterations: 4,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 2,
    },
    rest: [0, 0, 0, 1, 0, 0],
    mass: [1, 1],
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

test("integrates from rest to the absolute step it is asked for", () => {
  const simulate = prepareSimulateSoftBodyCore(pair(), null);
  const rest: IAutoMovieSoftBodyState = simulate(0, null);
  assert.equal(rest.step, 0);
  assert.deepEqual(Array.from(rest.positions), [0, 0, 0, 1, 0, 0]);
  // One semi-implicit Euler step: y = g dt^2.
  const one: IAutoMovieSoftBodyState = simulate(1, null);
  assert.equal(one.step, 1);
  assert.equal(one.positions[1], -9.8 * 0.01 * 0.01);
});

test("replays each read from rest, independent of earlier reads", () => {
  const simulate = prepareSimulateSoftBodyCore(pair(), null);
  const first: IAutoMovieSoftBodyState = simulate(1, null);
  simulate(2, null);
  const again: IAutoMovieSoftBodyState = simulate(1, null);
  assert.equal(again.step, 1);
  for (const [at, value] of first.positions.entries())
    assert.ok(Object.is(again.positions[at], value), `positions[${at}]`);
});

/** Read every step over counted boundary samples. */
function counted(history: IStepHistory): {
  read: (step: number, changed?: IAutoMovieSoftBodyBoundarySample[]) => IAutoMovieSoftBodyState;
  samples: IAutoMovieSoftBodyBoundarySample[];
  sample: (step: number, x: number) => IAutoMovieSoftBodyBoundarySample;
  work: { advances: number };
} {
  const work: { advances: number } = { advances: 0 };
  // The integrator reads a sample's releases once, in the advance that uses it.
  const sample = (step: number, x: number): IAutoMovieSoftBodyBoundarySample => ({
    step,
    anchors: [{ particle: 0, position: { x, y: 0, z: 0 } }],
    capsules: [],
    get released(): number[] {
      ++work.advances;
      return [];
    },
  });
  const samples: IAutoMovieSoftBodyBoundarySample[] = Array.from(
    { length: LONG + 1 },
    (_, step: number): IAutoMovieSoftBodyBoundarySample => sample(step, step / 100),
  );
  const simulate = prepareSimulateSoftBodyCore(led(), null, history);
  return {
    read: (step, boundaries = samples) => simulate(step, boundaries),
    samples,
    sample,
    work,
  };
}
const LONG: number = 24;

/** The pair with particle 0 led by a moving anchor. */
function led(): IAutoMovieSoftBodyDomain {
  const domain: IAutoMovieSoftBodyDomain = pair();
  return {
    ...domain,
    solver: { ...domain.solver, maxSteps: LONG },
    anchors: [
      { id: "lead", particle: 0, position: null, binding: { kind: "node", node: "lead", offset: { x: 0, y: 0, z: 0 } } },
    ],
  };
}

/** Assert two states equal elementwise, signed zero included. */
function assertSame(actual: IAutoMovieSoftBodyState, expected: IAutoMovieSoftBodyState): void {
  assert.equal(actual.step, expected.step);
  for (const key of ["positions", "velocities"] as const) {
    assert.equal(actual[key].length, expected[key].length);
    for (const [at, value] of expected[key].entries()) assert.ok(Object.is(actual[key][at], value), `${key}[${at}]`);
  }
}

describe("kept steps", () => {
  for (const stride of [1, 5, LONG]) {
    test(`read in any order as replays from zero at stride ${stride}`, () => {
      const fresh = (step: number): IAutoMovieSoftBodyState => {
        const { read } = counted({ bytes: 0 });
        return read(step);
      };
      const { read, work } = counted({ stride });
      for (let step: number = 0; step <= LONG; ++step) assertSame(read(step), fresh(step));
      assert.equal(work.advances, LONG);
      for (let at: number = 0; at <= 2 * LONG; ++at) {
        const step: number = at <= LONG ? LONG - at : (at * 7) % (LONG + 1);
        const before: number = work.advances;
        assertSame(read(step), fresh(step));
        assert.ok(work.advances - before <= stride - 1);
      }
    });
  }

  test("never serve a state of a replaced boundary", () => {
    const { read, samples, sample, work } = counted({ stride: 5 });
    read(LONG);
    const revised: IAutoMovieSoftBodyBoundarySample[] = [...samples];
    revised[12] = sample(12, 1);
    const before: number = work.advances;
    const after: IAutoMovieSoftBodyState = read(14, revised);
    // Step 10 is the latest kept step before the replaced sample.
    assert.equal(work.advances - before, 4);
    assertSame(after, prepareSimulateSoftBodyCore(led(), null)(14, revised));
    assertSame(read(14), prepareSimulateSoftBodyCore(led(), null)(14, samples));

    const moved: IAutoMovieSoftBodyBoundarySample[] = [sample(0, 0.5), ...samples.slice(1)];
    assertSame(read(3, moved), prepareSimulateSoftBodyCore(led(), null)(3, moved));
  });

  test("give an observer every step from zero", () => {
    const simulate = prepareSimulateSoftBodyCore(pair(), null, { stride: 1 });
    simulate(2, null);
    const steps: number[] = [];
    simulate(2, null, {
      step: (step: number): void => {
        steps.push(step);
      },
    });
    assert.deepEqual(steps, [1, 2]);
  });
});

test("refuses a step beyond the budget before integrating", () => {
  assert.throws(() => prepareSimulateSoftBodyCore(pair(), null)(3, null), {
    message:
      'soft body "pair" cannot be seeked to step 3: the declared budget stops at 2',
  });
});

describe("XPBD cord", () => {
  /** #3450's sag bound: 2 % of the sag. */
  const SAG: number = 0.02;
  const LINKS: number = 40;
  const SPAN: number = 0.8;
  // A 1 m, 40-link cord hung between anchors 0.8 m apart.
  const HUNG: IAutoMovieSoftBodyDomain = xpbdSoftCord(LINKS, 1, {
    anchors: [
      { id: "a", particle: 0, position: { x: -SPAN / 2, y: 1, z: 0 } },
      { id: "b", particle: LINKS, position: { x: SPAN / 2, y: 1, z: 0 } },
    ],
  });
  const COIL: IAutoMovieSoftBodyDomain = xpbdSoftCoil();
  const TURNS: number = XPBD_SOFT_COIL_TURNS;
  const RADIUS: number = XPBD_SOFT_COIL_RADIUS;

  /** Solve a domain to a step through the core solver. */
  const solve = (domain: IAutoMovieSoftBodyDomain, step: number = domain.solver.maxSteps): IAutoMovieSoftBodyState => prepareSimulateSoftBodyCore(domain, null)(step, null);
  /** The anchors' height less the lowest particle's. */
  const sag = (state: IAutoMovieSoftBodyState, top: number): number => {
    let low: number = Infinity;
    for (let i: number = 1; i < state.positions.length; i += 3) low = Math.min(low, state.positions[i]!);
    return top - low;
  };
  /** Bisect a monotone predicate's threshold geometrically on [1e-6, 1e6]. */
  const bisect = (below: (a: number) => boolean): number => {
    let lo: number = 1e-6;
    let hi: number = 1e6;
    for (let k: number = 0; k < 200; ++k) {
      const a: number = Math.sqrt(lo * hi);
      if (below(a)) lo = a;
      else hi = a;
    }
    return Math.sqrt(lo * hi);
  };
  /** The sag of a continuous inextensible catenary of length l between points s apart: l = 2a sinh(s/2a). */
  const catenary = (l: number, s: number): number => {
    const a: number = bisect((a) => 2 * a * Math.sinh(s / (2 * a)) > l);
    return a * (Math.cosh(s / (2 * a)) - 1);
  };
  /**
   * The sag of an even chain of equal rigid links with joint weights, as the
   * solver models a cord: link i rises at tan = (links/2 - i - 1/2) / (H/w),
   * H/w found by bisection on the span.
   */
  const chain = (links: number, l: number, s: number): number => {
    const link: number = l / links;
    const slopes = (a: number): number[] => Array.from({ length: links }, (_, i: number): number => (links / 2 - i - 1 / 2) / a);
    const a: number = bisect((a) => slopes(a).reduce((sum, t) => sum + link / Math.hypot(1, t), 0) < s);
    return slopes(a)
      .slice(0, links / 2)
      .reduce((sum, t) => sum + (link * t) / Math.hypot(1, t), 0);
  };
  /** The least distance between segments i and j by Ericson's clamped closed form (RTCD 5.1.9). */
  const segments = (p: ArrayLike<number>, i: number, j: number): number => {
    const v = (k: number): number[] => [p[k * 3]!, p[k * 3 + 1]!, p[k * 3 + 2]!];
    const [a0, a1, b0, b1] = [v(i), v(i + 1), v(j), v(j + 1)] as [number[], number[], number[], number[]];
    const d1: number[] = a1.map((x, k) => x - a0[k]!);
    const d2: number[] = b1.map((x, k) => x - b0[k]!);
    const r: number[] = a0.map((x, k) => x - b0[k]!);
    const dot = (u: number[], w: number[]): number => u[0]! * w[0]! + u[1]! * w[1]! + u[2]! * w[2]!;
    const clamp = (x: number): number => Math.max(0, Math.min(1, x));
    const [a, e, f, c, b] = [dot(d1, d1), dot(d2, d2), dot(d2, r), dot(d1, r), dot(d1, d2)];
    const denom: number = a * e - b * b;
    let s: number = denom !== 0 ? clamp((b * f - c * e) / denom) : 0;
    let t: number = (b * s + f) / e;
    if (t < 0) {
      t = 0;
      s = clamp(-c / a);
    } else if (t > 1) {
      t = 1;
      s = clamp((b - c) / a);
    }
    return Math.hypot(...[0, 1, 2].map((k) => a0[k]! + d1[k]! * s - (b0[k]! + d2[k]! * t)));
  };

  test("converges to the chain equilibrium as the step squared and matches the catenary within 2 %", () => {
    // A zero-compliance chain keeps a residual stretch falling with dt^2
    // (Macklin et al. 2019), so Richardson extrapolation gives the converged sag.
    const solved = (refine: number): number =>
      sag(
        solve(
          {
            ...HUNG,
            solver: { ...HUNG.solver, fixedStepDuration: HUNG.solver.fixedStepDuration / refine, maxSteps: HUNG.solver.maxSteps * refine },
          },
          HUNG.solver.maxSteps * refine,
        ),
        1,
      );
    const coarse: number = solved(1);
    const fine: number = solved(2);
    const converged: number = (4 * fine - coarse) / 3;
    const discrete: number = chain(LINKS, 1, SPAN);
    const expected: number = catenary(1, SPAN);
    assert.ok(Math.abs(discrete - expected) <= SAG * expected, "the chain is the catenary");
    assert.ok(Math.abs(converged - expected) <= SAG * expected, "the converged solve is the catenary");
    assert.ok(Math.abs(converged - discrete) < Math.abs(fine - discrete));
    assert.ok(Math.abs(fine - discrete) < Math.abs(coarse - discrete));
  });

  test("sags an elastic cord independently of the sweep count (Macklin, Mueller and Chentanez 2016, 4)", () => {
    const elastic = (iterations: number): number =>
      sag(solve({ ...HUNG, solver: { ...HUNG.solver, iterations, compliance: { structural: 1e-3, shear: 0, bend: 1e3 } } }), 1);
    const many: number = elastic(16);
    assert.ok(Math.abs(elastic(4) - many) <= SAG * many);
  });

  test("keeps a dropped coil's non-adjacent segments a cord diameter apart less one step's travel", () => {
    let least: number = Infinity;
    prepareSimulateSoftBodyCore(COIL, null)(COIL.solver.maxSteps, null, {
      step: (_step: number, positions: Float64Array): void => {
        for (let i: number = 0; i < TURNS; ++i) for (let j: number = i + 2; j < TURNS; ++j) least = Math.min(least, segments(positions, i, j));
      },
    });
    assert.ok(least >= 2 * RADIUS - COIL.solver.fixedStepDuration * COIL.solver.referenceSpeed);
  });

  test("holds over a bar below the capstan bound exp(mu pi) and slides above it", () => {
    const bar: number = 0.1;
    const half: number = 20;
    const drape: number[] = [];
    for (let k: number = 0; k <= 2 * half; ++k) {
      const u: number = (k / (2 * half)) * Math.PI;
      drape.push(-(bar + RADIUS) * Math.cos(u), (bar + RADIUS) * Math.sin(u) + 1, 0);
    }
    const slid = (ratio: number, mu: number): number => {
      const mass: number[] = new Array(2 * half + 1).fill(0.002);
      mass[0] = 0.05 * ratio;
      mass[2 * half] = 0.05;
      const base: IAutoMovieSoftBodyDomain = xpbdSoftCord(2 * half, 1, {});
      const end: IAutoMovieSoftBodyState = solve(
        {
          ...base,
          id: "capstan",
          rest: drape,
          mass,
          colliders: [{ kind: "sphere", id: "bar", center: { x: 0, y: 1, z: 0 }, radius: bar }],
          contact: { thickness: RADIUS, friction: mu },
          solver: { ...base.solver, maxSteps: 480 },
        },
        480,
      );
      // Slip lowers one end as far as it raises the other while settling lowers
      // both, so half the difference of the two drops is the slip alone.
      const last: number = 2 * half * 3 + 1;
      return (drape[1]! - end.positions[1]! - (drape[last]! - end.positions[last]!)) / 2;
    };
    const bound: number = Math.exp(0.3 * Math.PI);
    assert.ok(slid(0.8 * bound, 0.3) < RADIUS, "held under the bound");
    assert.ok(slid(1.5 * bound, 0.3) > 10 * RADIUS, "slides above the bound");
  });

  test("observes every step as the absolute seek gives it", () => {
    const seen: Map<number, number[]> = new Map();
    prepareSimulateSoftBodyCore(COIL, null)(120, null, {
      step: (step: number, positions: Float64Array): void => {
        if (step % 40 === 0) seen.set(step, Array.from(positions));
      },
    });
    for (const step of [40, 80, 120]) assert.deepEqual(solve(COIL, step).positions, seen.get(step));
  });
});

test("loads a tethered anchor with a settled one-sweep cord's weight, divided by the step's drag", () => {
  // Each step's prediction drops a free particle g dt^2 / (1 + dt drag) and the
  // constraints lift it back, so the anchor bears (rows - 1) m g / (1 + dt drag);
  // at one sweep the tethers carry the share the stretched edges leave.
  // Standard gravity, m/s^2 (CGPM 1901).
  const G: number = 9.80665;
  const [rows, dt, drag] = [6, 1 / 60, 10];
  const cord: IAutoMovieSoftBodyDomain = softPanel({
    columns: 1,
    rows,
    spacing: { u: 0.1, v: 0.1 },
    overrides: {
      solver: {
        fixedStepDuration: dt,
        gravity: { x: 0, y: -G, z: 0 },
        drag,
        iterations: 1,
        stiffness: { structural: 1, shear: 1, bend: 1 },
        compliance: { structural: 0, shear: 0, bend: 0 },
        referenceSpeed: 1,
        maxSteps: 600,
      },
      mass: new Array(rows).fill(1),
      anchors: [{ id: "top", particle: 0, position: null }],
      tethers: { distance: "geodesic", stretch: 1 },
    },
  });
  let last: IAutoMovieVector3 | undefined;
  prepareSimulateSoftBodyCore(cord, null)(600, null, {
    step: (_step, _positions, _velocities, held) => {
      last = held[0];
    },
  });
  const weight: number = ((rows - 1) * G) / (1 + dt * drag);
  assert.ok(last !== undefined && nclose(last.y, -weight, 1e-6 * weight) && nclose(last.x, 0, 1e-9) && nclose(last.z, 0, 1e-9));
});
