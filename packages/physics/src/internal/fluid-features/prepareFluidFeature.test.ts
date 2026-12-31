import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidFeature,
  IAutoMovieFluidFeatureFrame,
} from "@automovie/interface";

import type { IAutoMovieLowerFluidFeature } from "@automovie/interface";
import { AutoMoviePhysicsFluid } from "../../physics/AutoMoviePhysicsFluid";
import { prepareFluidFeature } from "./prepareFluidFeature";

function lowerFluidFeature(input: IAutoMovieLowerFluidFeature.IProps): IAutoMovieFluidFeatureFrame {
  return prepareFluidFeature(input)(input.time);
}

/** A walled two-cell dam at dt = 0.1, g = 10 with one upward jet. */
const dam: IAutoMovieFluidDomain = {
  version: 1,
  id: "dam",
  units: "meter",
  grid: { columns: 2, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  solver: {
    fixedStepDuration: 0.1,
    gravity: 10,
    drag: 0,
    dryDepth: 0,
    referenceDepth: 1,
    maxSteps: 10,
  },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0, 0],
  depth: [1, 0],
  solid: [false, false],
  sources: [],
  drains: [],
  emitters: [
    {
      id: "jet",
      column: 0,
      row: 0,
      rate: 10,
      lifetime: 1,
      speed: 1,
      direction: { x: 0, y: 1, z: 0 },
      spread: 0,
      size: 0.02,
      seed: 7,
    },
  ],
};

function feature(mode: IAutoMovieFluidFeature["mode"], domain: string = "dam"): IAutoMovieFluidFeature {
  return {
    id: "pool",
    environment: "house",
    space: "court",
    domain,
    mode,
    boundaries: [],
    material: null,
  };
}

test("solves a simulated feature at the step of its shot second", () => {
  // One step moves the 0.1 m³ upwind flux across the dam.
  const frame: IAutoMovieFluidFeatureFrame = lowerFluidFeature({
    feature: feature("simulated"),
    domain: dam,
    time: 0.1,
  });
  assert.equal(frame.feature, "pool");
  assert.equal(frame.state.step, 1);
  assert.deepEqual(frame.state.depth, [1 - 0.1, 0.1]);
  assert.equal(frame.surface.step, 1);
  assert.equal(frame.drops.step, 1);
  assert.deepEqual(frame.drops.particles.map((particle) => particle.index), [0, 1]);
});

test("tops the frame's surface at the frame's own deepest fluid", () => {
  // The bed and the lattice origin are both at zero height.
  const frame: IAutoMovieFluidFeatureFrame = lowerFluidFeature({ feature: feature("simulated"), domain: dam, time: 0.1 });
  assert.ok(frame.surface.bounds !== null);
  assert.equal(frame.surface.bounds.max.y, Math.max(...frame.state.depth));
});

test("reads step zero for a static feature at any second", () => {
  const frame = lowerFluidFeature({ feature: feature("static"), domain: dam, time: 0.5 });
  assert.equal(frame.state.step, 0);
  assert.deepEqual(frame.state.depth, [1, 0]);
  assert.deepEqual(frame.drops.particles.map((particle) => particle.index), [0]);
});

test("reads a prepared feature at seconds in any order as single lowerings", () => {
  for (const mode of ["static", "simulated"] as const) {
    const read = prepareFluidFeature({ feature: feature(mode), domain: dam });
    for (const time of [0.3, 0.1, 0.5, 0.5, 0])
      assert.deepStrictEqual(
        read(time),
        lowerFluidFeature({ feature: feature(mode), domain: dam, time }),
      );
  }
});

test("shares one step's state and surface without exposing mutable replay data", () => {
  const read = prepareFluidFeature({ feature: feature("simulated"), domain: dam });
  const first: IAutoMovieFluidFeatureFrame = read(0.1);
  assert.throws(() => { first.state.depth[0] = 0; }, TypeError);
  assert.throws(() => { first.surface.mesh.positions[0] = 50; }, TypeError);
  const second: IAutoMovieFluidFeatureFrame = read(0.15);
  assert.equal(second.state, first.state);
  assert.equal(second.surface, first.surface);
  assert.deepEqual(second.state.depth, [0.9, 0.1]);
  assert.equal(second.surface.mesh.positions[0], 0);
  assert.notEqual(read(0.2).state, first.state);
});

test("refuses a feature bound to another domain", () => {
  assert.throws(() => lowerFluidFeature({ feature: feature("static", "lake"), domain: dam, time: 0 }), {
    message: 'fluid feature "pool" binds fluid domain "lake", not "dam"',
  });
});

test("drops alone follow the same fixed steps across seeks, before the begin and behind the last step", () => {
  const drops = AutoMoviePhysicsFluid.prepareDrops(dam);
  const fluid = prepareFluidFeature({ feature: feature("simulated"), domain: dam });
  for (const time of [0, 0.3, 1, 0.1, 0.3, -0.1, 1.1])
    assert.deepEqual(drops(time).value, fluid(time).drops);
});

test("stands from the last step on that it can reach", () => {
  const read = prepareFluidFeature({ feature: feature("simulated"), domain: dam });
  const last: IAutoMovieFluidFeatureFrame = read(1);
  for (const time of [1.1, 7, Infinity]) {
    assert.deepStrictEqual(read(time), last);
    assert.equal(read(time).surface, last.surface);
  }
  assert.equal(last.state.step, dam.solver.maxSteps);
  assert.equal(AutoMoviePhysicsFluid.stepAt(dam, 7), 70);
});

test("static feature preparation skips PDE baking even when maxSteps is huge", () => {
  const measureFloat64 = (maxSteps: number): { readonly frame: IAutoMovieFluidFeatureFrame; readonly floats: number } => {
    const OriginalFloat64 = globalThis.Float64Array;
    let floats: number = 0;
    globalThis.Float64Array = new Proxy(OriginalFloat64, {
      construct(target, args, newTarget) {
        const built = Reflect.construct(target, args, newTarget) as Float64Array;
        floats += built.length;
        return built;
      },
    });
    try {
      const read = prepareFluidFeature({
        feature: feature("static"),
        domain: { ...dam, solver: { ...dam.solver, maxSteps } },
      });
      return { frame: read(500), floats };
    } finally {
      globalThis.Float64Array = OriginalFloat64;
    }
  };
  const small = measureFloat64(10);
  const large = measureFloat64(100_000);
  assert.equal(large.frame.state.step, 0);
  assert.deepEqual(large.frame.state.depth, [1, 0]);
  assert.equal(large.floats, small.floats, `static PDE baking must not scale with maxSteps (${large.floats} vs ${small.floats})`);
});

test("keeps each drop launch depth from its birth step and caches frozen drops per frame", () => {
  const read = prepareFluidFeature({ feature: feature("simulated"), domain: dam });
  const step0 = read(0);
  const step2 = read(0.2);
  const birth0 = step2.drops.particles.find((p) => p.index === 0)!;
  const birth2 = step2.drops.particles.find((p) => p.index === 2)!;
  assert.ok(step2.state.depth[0]! < step0.state.depth[0]! - 0.1);
  // Drop 0 was born at t = 0 with depth 1.0 (age 0.2, v0 = 1, g = 10 => y = 1 + 0.2 - 0.2 = 1.0).
  assert.ok(Math.abs(birth0.position.y - 1.0) <= 1e-12, `got ${birth0.position.y}`);
  // Positive control: drop 2 born at t = 0.2 launches from step 2's lower depth.
  assert.ok(Math.abs(birth2.position.y - step2.state.depth[0]!) <= 1e-12, `got ${birth2.position.y}`);
  assert.deepEqual(AutoMoviePhysicsFluid.prepareDrops(dam)(0.2).value, step2.drops);

  for (const mode of ["static", "simulated"] as const) {
    const counts: number[] = [];
    for (const repeats of [8, 16]) {
      const f = prepareFluidFeature({
        feature: feature(mode),
        domain: {
          ...dam,
          emitters: [{ ...dam.emitters[0]!, spread: 0.25 }],
        },
      });
      const first = f(0.1);
      let reused = 0;
      for (let i = 0; i < repeats; ++i)
        if (f(0.1).drops === first.drops) ++reused;
      counts.push(reused);
      if (mode === "simulated") assert.notEqual(f(0.2).drops, first.drops);
    }
    assert.deepEqual(counts, [8, 16]);
  }
});

test("alternating multi-emitter birth steps preserve exact launch heights and evict drops under STEP_HISTORY_BYTES (Finding 10)", () => {
  const twoEmitterDam: IAutoMovieFluidDomain = {
    ...dam,
    emitters: [
      dam.emitters[0]!,
      {
        ...dam.emitters[0]!,
        id: "jet2",
        column: 1,
        row: 0,
        rate: 7,
        seed: 13,
      },
    ],
  };
  const readFeature = prepareFluidFeature({ feature: feature("simulated"), domain: twoEmitterDam });
  const readDrops = AutoMoviePhysicsFluid.prepareDrops(twoEmitterDam);
  for (const t of [0.5, 0.2, 0.7, 0.3, 0.5]) {
    const f = readFeature(t);
    const d = readDrops(t).value;
    assert.deepStrictEqual(d, f.drops);
    // Verify each particle launched from its own emitter's birth-step depth.
    const rateOf = (id: string) => (id === "jet" ? 10 : 7);
    const cellOf = (id: string) => (id === "jet" ? 0 : 1);
    for (const p of f.drops.particles) {
      const birthTime = p.index / rateOf(p.emitter);
      const age = Math.max(0, f.state.time - birthTime);
      const birthFrame = readFeature(birthTime);
      const expectedY = birthFrame.state.depth[cellOf(p.emitter)]! + 1 * age - 5 * age * age;
      assert.ok(Math.abs(p.position.y - expectedY) <= 1e-12, `emitter=${p.emitter} idx=${p.index} got=${p.position.y} expected=${expectedY}`);
    }
  }
});
