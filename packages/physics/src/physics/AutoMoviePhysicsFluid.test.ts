import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieFluidDomain, IAutoMovieFluidEmitter, IAutoMovieFluidState } from "@automovie/interface";

import { basinEnvironment } from "../internal/test/motions/basinEnvironment";
import { flatBasin } from "../internal/test/motions/flatBasin";
import { fluidDomain } from "../internal/test/motions/fluidDomain";
import { AutoMoviePhysicsFluid } from "./AutoMoviePhysicsFluid";

/** A domain with the given clock, wave and spacing scales. */
function scaled(
  dt: number,
  gravity: number,
  depth: number,
  cellX: number,
  cellZ: number,
): IAutoMovieFluidDomain {
  const base: IAutoMovieFluidDomain = fluidDomain();
  return fluidDomain({
    grid: { ...base.grid, cellX, cellZ },
    solver: {
      ...base.solver,
      fixedStepDuration: dt,
      gravity,
      referenceDepth: depth,
    },
  });
}

describe("AutoMoviePhysicsFluid.courantNumber", () => {
  it("is dt sqrt(g h) times the reciprocal cell norm and linear in the step", () => {
    // 0.125 * sqrt(8 * 2) * sqrt(1 + 1) = sqrt(2) / 2.
    assert.ok(
      nclose(AutoMoviePhysicsFluid.courantNumber(scaled(0.125, 8, 2, 1, 1)), Math.SQRT2 / 2, 1e-15),
    );
    assert.ok(
      nclose(AutoMoviePhysicsFluid.courantNumber(scaled(1 / 16, 8, 2, 1, 1)), Math.SQRT2 / 4, 1e-15),
    );
  });

  it("keeps the ordinary product order at the unit threshold", () => {
    const onLimit: number = 1 / (4 * Math.SQRT2);
    const cases: [number, number][] = [
      [onLimit - Number.EPSILON / 8, 1 - Number.EPSILON],
      [onLimit, 1],
      [onLimit + Number.EPSILON / 8, 1 + Number.EPSILON],
    ];
    for (const [dt, expected] of cases)
      assert.equal(AutoMoviePhysicsFluid.courantNumber(scaled(dt, 8, 2, 1, 1)), expected);
  });

  it("cancels extreme clock, wave and spacing scales by binary exponents", () => {
    const tiny: number = Number.MIN_VALUE;
    const huge: number = Number.MAX_VALUE;
    const cases: [string, [number, number, number, number, number], number][] = [
      ["narrow mixed grid", [2, 1e-200, 1e-200, 1e-200, 1], 2],
      ["wide square grid", [0.5, 1e200, 1e200, 1e200, 1e200], Math.SQRT2 / 2],
      ["subnormal operands", [0.5, tiny, tiny, tiny, tiny], Math.SQRT2 / 2],
      ["clock and wave product", [huge, 4, 4, huge, huge], 4 * Math.SQRT2],
      ["gravity and depth product", [1 / 64, 1e200, 1e200, 1, 1], (1e200 * Math.SQRT2) / 64],
    ];
    for (const [title, input, expected] of cases) {
      const domain: IAutoMovieFluidDomain = scaled(...input);
      assert.ok(nclose(AutoMoviePhysicsFluid.courantNumber(domain), expected, expected * 1e-15), title);
      assert.ok(nclose(AutoMoviePhysicsFluid.domainBudget(domain).courant, expected, expected * 1e-15), title);
    }
  });

  it("rounds the final range to subnormal, zero or infinity", () => {
    const tiny: number = Number.MIN_VALUE;
    const huge: number = Number.MAX_VALUE;
    assert.equal(AutoMoviePhysicsFluid.courantNumber(scaled(tiny, 1, 1, 1, huge)), tiny);
    assert.equal(AutoMoviePhysicsFluid.courantNumber(scaled(tiny, 1, 1, huge, huge)), 0);
    assert.equal(AutoMoviePhysicsFluid.courantNumber(scaled(huge, huge, huge, 1, 1)), Infinity);
  });
});

describe("AutoMoviePhysicsFluid.domainBudget", () => {
  it("counts the cells, faces, state bytes and worst-case updates of a 2 x 1 grid", () => {
    const budget = AutoMoviePhysicsFluid.domainBudget(fluidDomain());
    // 2 cells; (2 + 1) * 1 x-faces and 2 * (1 + 1) z-faces; 8 bytes each.
    assert.deepEqual(
      [
        budget.domain,
        budget.cells,
        budget.faces,
        budget.stateBytes,
        budget.maxSteps,
        budget.worstCaseCellUpdates,
        budget.dropCap,
      ],
      ["pond", 2, 7, 72, 1000, 2000, 0],
    );
  });

  it("states a 6 x 4 basin's cost and sums the living drops of its emitters", (): void => {
    const domain = flatBasin({
      columns: 6,
      rows: 4,
      depth: 0.25,
      overrides: { id: "budgeted", emitters: [emitter("mist", 1), emitter("veil", 0.3)] },
    });
    const budget = AutoMoviePhysicsFluid.domainBudget(domain);
    // 24 cells; 7 * 4 x-faces and 6 * 5 z-faces; 8 drops and 2.4, rounded up.
    assert.deepEqual(
      [
        budget.domain,
        budget.cells,
        budget.faces,
        budget.stateBytes,
        budget.maxSteps,
        budget.worstCaseCellUpdates,
        budget.dropCap,
      ],
      ["budgeted", 24, 58, 8 * (24 + 58), domain.solver.maxSteps, 24 * domain.solver.maxSteps, 11],
    );
    const { fixedStepDuration: dt, gravity, referenceDepth } = domain.solver;
    const { cellX, cellZ } = domain.grid;
    const courant: number =
      dt * Math.sqrt(gravity * referenceDepth) * Math.sqrt(1 / (cellX * cellX) + 1 / (cellZ * cellZ));
    assert.equal(budget.courant, courant);
    assert.equal(AutoMoviePhysicsFluid.courantNumber(domain), courant);
    assert.ok(budget.courant <= 1);
  });
});

describe("AutoMoviePhysicsFluid.digest", () => {
  it("is eight hex digits, stable for a replay and sensitive to one ulp and one step", () => {
    const domain = flatBasin({ columns: 6, rows: 4, depth: 0.25 });
    const state = AutoMoviePhysicsFluid.simulate(domain, 12);
    const digest: string = AutoMoviePhysicsFluid.digest(state);
    assert.match(digest, /^[0-9a-f]{8}$/);
    assert.equal(AutoMoviePhysicsFluid.digest(AutoMoviePhysicsFluid.simulate(domain, 12)), digest);
    const nudged: IAutoMovieFluidState = {
      ...state,
      depth: state.depth.map((value: number, index: number): number =>
        index === 5 ? value + Number.EPSILON * value : value,
      ),
    };
    assert.notEqual(AutoMoviePhysicsFluid.digest(nudged), digest);
    assert.notEqual(AutoMoviePhysicsFluid.digest(AutoMoviePhysicsFluid.simulate(domain, 13)), digest);
  });
});

describe("AutoMoviePhysicsFluid.validateFeatures", () => {
  it("admits empty feature and domain lists", () => {
    assert.ok(
      AutoMoviePhysicsFluid.validateFeatures({ environment: basinEnvironment(), features: [], domains: [] }).success,
    );
  });
});

describe("AutoMoviePhysicsFluid.simulate", () => {
  // Two cells, dx = dz = 1, g = 8, dt = 1/8, walls, h = [1.5, 0.5] on a flat bed.
  it("starts from the authored state at rest", () => {
    const initial = AutoMoviePhysicsFluid.simulate(fluidDomain(), 0);
    assert.deepEqual(
      [initial.depth, initial.velocityX, initial.velocityZ, initial.volume, initial.time],
      [[1.5, 0.5], [0, 0, 0], [0, 0, 0, 0], 2, 0],
    );
  });

  it("matches the hand-computed momentum and upwind flux of the first two steps", () => {
    // Step 1: u = -dt g (0.5 - 1.5) = 1; Q = u h dz dt = 0.1875 from the deeper cell.
    const first = AutoMoviePhysicsFluid.simulate(fluidDomain(), 1);
    assert.deepEqual(
      [first.depth, first.velocityX, first.velocityZ, first.volume, first.time],
      [[1.3125, 0.6875], [0, 1, 0], [0, 0, 0, 0], 2, 0.125],
    );
    // Step 2: u = 1 - dt g (0.6875 - 1.3125) = 1.625; Q = 1.625 * 1.3125 / 8.
    const second = AutoMoviePhysicsFluid.simulate(fluidDomain(), 2);
    assert.deepEqual(
      [second.depth, second.velocityX, second.volume],
      [[1.0458984375, 0.9541015625], [0, 1.625, 0], 2],
    );
    assert.deepEqual(
      [second.sourceVolume, second.drainVolume, second.outflowVolume, second.domain, second.step],
      [0, 0, 0, "pond", 2],
    );
  });
});

describe("AutoMoviePhysicsFluid.initial and prepareDrops", () => {
  it("reads step 0 across unrelated basins and rescales depths and volumes consistently", () => {
    const pond = AutoMoviePhysicsFluid.initial(fluidDomain());
    assert.deepEqual(
      [pond.step, pond.time, pond.depth, pond.volume],
      [0, 0, [1.5, 0.5], 2],
    );

    const sL: number = 2.5;
    const base = flatBasin({ columns: 4, rows: 3, depth: 0.4 });
    const bigger = flatBasin({
      columns: 4,
      rows: 3,
      depth: 0.4 * sL,
      overrides: {
        grid: { ...base.grid, cellX: base.grid.cellX * sL, cellZ: base.grid.cellZ * sL },
        solver: { ...base.solver, referenceDepth: base.solver.referenceDepth * sL },
      },
    });
    const s0 = AutoMoviePhysicsFluid.initial(base);
    const s1 = AutoMoviePhysicsFluid.initial(bigger);
    assert.equal(s0.step, 0);
    assert.equal(s1.step, 0);
    assert.ok(nclose(s1.depth[0]! / s0.depth[0]!, sL, 1e-12));
    assert.ok(nclose(s1.volume / s0.volume, sL * sL * sL, 1e-12));
  });

  it("emits drops from emitter origin and scales drop heights with length and time", () => {
    const base = flatBasin({
      columns: 4,
      rows: 3,
      depth: 0.5,
      overrides: { id: "drops", emitters: [emitter("jet", 1)] },
    });
    const { value: { particles }, success } = AutoMoviePhysicsFluid.prepareDrops(base)(0.5);
    assert.ok(success);
    assert.ok(particles.length > 0);
    for (const drop of particles) {
      assert.equal(drop.emitter, "jet");
      assert.ok(drop.ageRatio >= 0 && drop.ageRatio <= 1);
    }

    // Four times the length in half the time: speeds are 8 times and accelerations 16 times as great.
    const [length, time]: readonly number[] = [4, 1 / 2];
    const jet: IAutoMovieFluidEmitter = emitter("jet", 1);
    const greater: IAutoMovieFluidDomain = flatBasin({
      columns: 4,
      rows: 3,
      depth: 0.5 * length,
      overrides: {
        id: "drops",
        grid: { ...base.grid, cellX: base.grid.cellX * length, cellZ: base.grid.cellZ * length },
        solver: {
          ...base.solver,
          fixedStepDuration: base.solver.fixedStepDuration * time,
          gravity: (base.solver.gravity * length) / time / time,
          referenceDepth: base.solver.referenceDepth * length,
        },
        emitters: [{
          ...jet,
          rate: jet.rate / time,
          lifetime: jet.lifetime * time,
          speed: (jet.speed * length) / time,
          size: jet.size * length,
        }],
      },
    });
    const scaledDrops = AutoMoviePhysicsFluid.prepareDrops(greater)(0.5 * time);
    assert.ok(scaledDrops.success);
    assert.deepEqual(
      scaledDrops.value.particles.map(({ index, position: { x, y, z } }) => [index, x, y, z]),
      particles.map(({ index, position: { x, y, z } }) => [index, x * length, y * length, z * length]),
    );
  });

  it("tells a second before the begin and one behind the last step, and keeps the drops of the nearest step", () => {
    for (const [dt, maxSteps] of [[1 / 64, 8], [1, 3]]) {
      const base = flatBasin({ columns: 2, rows: 1, depth: 0.5 });
      const sample = AutoMoviePhysicsFluid.prepareDrops({
        ...base,
        solver: { ...base.solver, fixedStepDuration: dt, maxSteps, gravity: 1 / 64 },
        emitters: [emitter("jet", 1)],
      });
      const last: number = dt * maxSteps;
      for (const [second, step] of [[-dt, 0], [0, 0], [last, maxSteps], [1.5 * last, maxSteps]]) {
        const read = sample(second);
        assert.equal(read.value.step, step);
        assert.deepEqual(
          read.success ? [] : read.errors.map(({ kind, value }) => [kind, value]),
          second < 0 || second > last ? [["range", second]] : [],
        );
      }
    }
  });
});

/** A valid emitter of eight drops a second that live so long. */
function emitter(id: string, lifetime: number): IAutoMovieFluidEmitter {
  return {
    id,
    column: 0,
    row: 0,
    rate: 8,
    lifetime,
    speed: 2,
    direction: { x: 0, y: 1, z: 0 },
    spread: 0,
    size: 0.05,
    seed: 1,
  };
}
