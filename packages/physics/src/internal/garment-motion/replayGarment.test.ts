import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieRigidTransform,
  IAutoMovieSoftBodyBoundarySample,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { AutoMoviePhysicsGarmentMotion as Motion } from "../../garment/AutoMoviePhysicsGarmentMotion";
import { replayGarment } from "./replayGarment";
import { shrinkGarmentBody } from "./shrinkGarmentBody";

const fabric: IAutoMovieGarmentFabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
};
const [RADIUS, HEIGHT, AROUND, ROWS, DT]: [number, number, number, number, number] = [0.1, 0.3, 16, 8, 0.01];
const upright = { x: 0, y: 0, z: 0, w: 1 };
const limb = (x: number): IAutoMovieRigidTransform[] => [{ position: { x, y: 0, z: 0 }, rotation: upright }];

/** A sleeve sewn along one line around an upright limb, held by its upper rim. */
function sleeve(radius: number): { domain: IAutoMovieMotionIndexedCloth; worn: Omit<Motion.IWorn, "approach" | "frames"> } {
  const flat: { x: number; y: number }[] = [];
  const particles: number[] = [];
  const indices: number[] = [];
  const rest: number[] = [];
  const side: number = 2 * RADIUS * Math.sin(Math.PI / AROUND);
  for (let row: number = 0; row <= ROWS; ++row)
    for (let i: number = 0; i <= AROUND; ++i) {
      const y: number = HEIGHT * row / ROWS;
      flat.push({ x: side * i, y });
      particles.push(row * AROUND + i % AROUND);
      if (i === AROUND) continue;
      const angle: number = -2 * Math.PI * i / AROUND;
      rest.push(RADIUS * Math.cos(angle), y - HEIGHT / 2, RADIUS * Math.sin(angle));
      if (row === ROWS) continue;
      const a: number = row * (AROUND + 1) + i;
      const b: number = a + AROUND + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const count: number = rest.length / 3;
  const topology: IAutoMovieGarmentTopology = {
    flat, particles, indices, panels: flat.map(() => "sheet"), seams: [], rims: [],
    masses: Array.from({ length: count }, () => fabric.density * side * AROUND * HEIGHT / count),
  };
  return {
    domain: {
      type: "indexed-cloth", version: 1, id: "sleeve", units: "meter", rest, mass: [...topology.masses],
      indices: indices.map((i) => particles[i]!), rims: { hem: 0 }, states: [], colliders: [], wind: null,
      selfCollision: true,
      solver: { fixedStepDuration: DT, gravity: { x: 0, y: -9.80665, z: 0 }, drag: 0, iterations: 1,
        referenceSpeed: 1, maxSteps: 20, stretchCompliance: 0 },
      anchors: Array.from({ length: AROUND }, (_, i) => {
        const particle: number = ROWS * AROUND + i;
        return { id: String(i), particle, position: null, binding: { kind: "actor-bone" as const, actor: "a",
          bone: "leftUpperArm" as const,
          offset: { x: rest[3 * particle]!, y: rest[3 * particle + 1]!, z: rest[3 * particle + 2]! } } };
      }),
    },
    worn: {
      wearer: "a", topology, pattern: { panels: [{ id: "sheet", grain: { x: 0, y: 1 }, edges: [] }] }, fabric,
      stretch: 0.1, clearance: 0.002,
      solids: [
        { id: "leftUpperArm", parent: null, shapes: [{ id: "limb", material: "", kind: "capsule", radius,
          halfLength: HEIGHT, transform: { position: { x: 0, y: 0, z: 0 }, rotation: upright } }] },
      ],
    },
  };
}

function play(radius: number, places: readonly number[], approach: readonly number[] = [0]): Float64Array[] {
  const { domain, worn } = sleeve(radius);
  const boundaries: IAutoMovieSoftBodyBoundarySample[] = places.map((x, step) => ({
    step, capsules: [], anchors: domain.anchors.map(({ particle, binding }) => {
      assert.ok(binding?.kind === "actor-bone");
      return { particle, position: { ...binding.offset, x: binding.offset.x + x } };
    }),
  }));
  const result = replayGarment(domain, boundaries, {
    ...worn, approach: approach.map(limb), frames: places.map(limb),
  });
  assert.ok(result.success, JSON.stringify(result));
  assert.equal(result.value.frames.length, places.length);
  assert.equal(result.value.rims.get("hem")!.length, AROUND);
  return [...result.value.frames];
}

/** Least distance of the cloth's particles from the limb's axis. */
function gap(frame: Float64Array, x: number): number {
  let least: number = Infinity;
  for (let i: number = 0; i < frame.length; i += 3) least = Math.min(least, Math.hypot(frame[i]! - x, frame[i + 2]!));
  return least;
}

describe("replayGarment", () => {
  it("keeps a sleeve outside the limb that carries it, twice alike", () => {
    const places: number[] = Array.from({ length: 11 }, (_, step) => 0.004 * step);
    const frames: Float64Array[] = play(0.085, places);
    for (const [step, frame] of frames.entries())
      assert.ok(gap(frame, places[step]!) > 0.087, `${step}: ${gap(frame, places[step]!)}`);
    assert.deepEqual(play(0.085, places), frames);
  });

  it("leads the cloth from the stance it was fitted in to the entry pose", () => {
    const [frame] = play(0.085, [0.05], [0, 0.02, 0.05]);
    assert.ok(gap(frame!, 0.05) > 0.087, `${gap(frame!, 0.05)}`);
  });

  it("lets a limb that reaches through the cloth press it out", () => {
    // The corners around a limb of 0.096 m reach past the middle of the sleeve's flat sides.
    const [frame] = play(0.096, [0]);
    assert.ok(gap(frame!, 0) > 0.098, `${gap(frame!, 0)}`);
  });

  it("refuses poses that do not match the boundaries", () => {
    const { domain, worn } = sleeve(0.085);
    const result = replayGarment(domain, [], { ...worn, approach: [], frames: [] });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path }) => path), ["boundaries", "worn.approach"]);
  });
});

const [SIDE, CELLS, CORNERS]: [number, number, number] = [0.02, 2, 9];

/** Level squares of cloth one above the other at the given heights, on no body. */
function squares(heights: readonly number[], solver: { dt: number; gravity: number } = { dt: DT, gravity: 0 }): {
  domain: IAutoMovieMotionIndexedCloth;
  worn: Motion.IWorn;
} {
  const flat: { x: number; y: number }[] = [];
  const indices: number[] = [];
  const rest: number[] = [];
  for (const height of heights) {
    const base: number = flat.length;
    for (let i: number = 0; i <= CELLS; ++i)
      for (let j: number = 0; j <= CELLS; ++j) {
        flat.push({ x: SIDE * i / CELLS, y: SIDE * j / CELLS });
        rest.push(SIDE * i / CELLS, height, SIDE * j / CELLS);
        if (i === CELLS || j === CELLS) continue;
        const a: number = base + (CELLS + 1) * i + j;
        const b: number = a + CELLS + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
  }
  const masses: number[] = flat.map(() => 0);
  for (const corner of indices) masses[corner]! += fabric.density * (SIDE / CELLS) ** 2 / 6;
  const topology: IAutoMovieGarmentTopology = {
    flat, indices, masses, panels: flat.map(() => "sheet"), particles: flat.map((_, i) => i), seams: [], rims: [],
    closures: heights.length > 1 ? [{ id: "button", left: 0, right: CORNERS }] : [],
  };
  return {
    domain: {
      type: "indexed-cloth", version: 1, id: "squares", units: "meter", rest, mass: masses, indices, rims: {},
      states: [], colliders: [], wind: null, selfCollision: true, anchors: [],
      solver: { fixedStepDuration: solver.dt, gravity: { x: 0, y: -solver.gravity, z: 0 }, drag: 0, iterations: 1,
        referenceSpeed: 1, maxSteps: 20, stretchCompliance: 0 },
    },
    worn: { wearer: "a", topology, pattern: { panels: [{ id: "sheet", grain: { x: 1, y: 0 }, edges: [] }] }, fabric,
      stretch: 0.1, clearance: 0.002, solids: [], approach: [[]], frames: [] },
  };
}

function solve(
  { domain, worn }: ReturnType<typeof squares>,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
  below?: readonly Motion.ILayer[],
): Motion.IHistory {
  const result = replayGarment(domain, boundaries, { ...worn, frames: boundaries.map(() => []) }, below);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

describe("replayGarment on layers, closures and air", () => {
  /** Draw two squares apart by their far corners. Return the gap at the closure of each frame. */
  function draw(joined: (step: number) => boolean, fastened?: readonly string[]): number[] {
    const cloth = squares([0, 0.004]);
    const far: number = CORNERS - 1;
    const { frames } = solve({ ...cloth, worn: { ...cloth.worn, fastened } }, Array.from({ length: 13 }, (_, step) => ({
      step, capsules: [], joins: joined(step) ? [{ left: 0, right: CORNERS }] : undefined,
      anchors: [
        { particle: far, position: { x: SIDE, y: 0, z: SIDE } },
        { particle: far + CORNERS, position: { x: SIDE, y: 0.004 + 0.001 * step, z: SIDE } },
      ],
    })));
    return frames.map((xyz) => Math.hypot(xyz[0]! - xyz[3 * CORNERS]!,
      xyz[1]! - xyz[3 * CORNERS + 1]!, xyz[2]! - xyz[3 * CORNERS + 2]!));
  }
  const shut = (gap: number): boolean => gap > fabric.thickness && gap < fabric.thickness + 0.002;

  it("holds joined particles one thickness apart until their join ends", () => {
    const gaps: number[] = draw((step) => step <= 6);
    assert.ok(gaps.slice(0, 7).every(shut), JSON.stringify(gaps));
    // The corners swing about the far ones, so they part only as the cloth gains speed.
    assert.ok(gaps.slice(7).every((gap, i) => gap > gaps[6 + i]!), JSON.stringify(gaps));
    assert.ok(!shut(gaps.at(-1)!), JSON.stringify(gaps));
  });

  it("keeps a fastened closure shut throughout, and an open one apart", () => {
    const gaps: number[] = draw(() => false, ["button"]);
    assert.ok(gaps.every(shut), JSON.stringify(gaps));
    // Lifting the far corner of a free sheet first turns the near one down.
    const open: number[] = draw(() => false, []);
    assert.ok(!open.some(shut), JSON.stringify(open));
  });

  it("rests a garment on the rising one below, which does not feel it", () => {
    const lower = squares([0]);
    const boundaries: IAutoMovieSoftBodyBoundarySample[] = Array.from({ length: 13 }, (_, step) => ({
      step, capsules: [], anchors: Array.from({ length: CORNERS }, (_, particle) => ({
        particle, position: { x: lower.domain.rest[3 * particle]!, y: 0.0005 * step, z: lower.domain.rest[3 * particle + 2]! },
      })),
    }));
    const history = solve(lower, boundaries);
    const before = structuredClone(history);
    const layer: Motion.ILayer = {
      id: "lower", indices: lower.domain.indices, thickness: fabric.thickness, start: lower.domain.rest, history,
    };
    const upper = squares([0.003], { dt: DT, gravity: 9.80665 });
    const free = boundaries.map(({ step }) => ({ step, capsules: [], anchors: [] }));
    const { frames } = solve(upper, free, [layer]);
    assert.deepEqual(history, before);
    for (const [step, xyz] of frames.entries())
      for (let i: number = 1; i < xyz.length; i += 3) {
        const gap: number = xyz[i]! - history.frames[step]![i]!;
        assert.ok(gap > fabric.thickness, `${step}: ${gap}`);
        if (step === 12) assert.ok(gap < 0.004, `${gap}`);
      }
    const refused = replayGarment(upper.domain, free, { ...upper.worn, frames: free.map(() => []) },
      [{ ...layer, history: { ...history, approach: [] } }]);
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors.map(({ path }) => path), ["below[lower]"]);
  });

  it("carries a free cloth toward the wind's speed and never past it", () => {
    // An explicit step of this drag would throw the cloth past the air in one step.
    const [dt, speed] = [0.1, 5];
    const cloth = squares([0], { dt, gravity: 0 });
    const aerodynamics = { wind: { mean: { x: 0, y: speed, z: 0 } }, drag: 1.2, lift: 0, twoSided: true };
    const { frames } = solve({ ...cloth, worn: { ...cloth.worn, aerodynamics } },
      Array.from({ length: 13 }, (_, step) => ({ step, capsules: [], anchors: [] })));
    let last: number = 0;
    for (let step: number = 1; step < frames.length; ++step) {
      const next: number = (frames[step]![1]! - frames[step - 1]![1]!) / dt;
      assert.ok(next > last && next < speed, `${step}: ${next}`);
      last = next;
    }
    assert.ok(last > 0.9 * speed, `${last}`);
  });
});

/** Boundaries without a hold but the one given. */
function free(steps: number, anchors: IAutoMovieSoftBodyBoundarySample["anchors"] = []): IAutoMovieSoftBodyBoundarySample[] {
  return Array.from({ length: steps + 1 }, (_, step) => ({ step, capsules: [], anchors }));
}

/** The square with other colliders and room for more steps. */
function beside(cloth: ReturnType<typeof squares>, colliders: IAutoMovieMotionIndexedCloth["colliders"], maxSteps: number = 20): ReturnType<typeof squares> {
  return { ...cloth, domain: { ...cloth.domain, colliders, solver: { ...cloth.domain.solver, maxSteps } } };
}

describe("replayGarment from a take that begins in motion", () => {
  it("hangs a sleeve on a running limb as on a still one", () => {
    const steps: number[] = Array.from({ length: 9 }, (_, step) => step);
    const still = play(0.085, steps.map(() => 0));
    // Two metres per second. A cloth that began at rest would trail by two centimetres after the first step.
    const running = play(0.085, steps.map((step) => 0.02 * step));
    for (const [step, frame] of running.entries())
      for (let i: number = 0; i < frame.length; ++i) {
        const own: number = frame[i]! - (i % 3 ? 0 : 0.02 * step);
        assert.ok(nclose(own, still[step]![i]!, 0.001), `${step}: ${own - still[step]![i]!}`);
      }
  });
});

describe("replayGarment through cuts", () => {
  const steps: number = 18;
  const held = squares([0], { dt: DT, gravity: 9.80665 });
  const edge = [0, 1, 2].map((particle) => ({
    particle, position: { x: 0, y: 0, z: held.domain.rest[3 * particle + 2]! },
  }));
  const slit: Motion.ICut = { type: "line", id: "slit", panel: "sheet", start: DT, end: 4 * DT,
    points: [{ x: 0.0101, y: -0.001 }, { x: 0.0099, y: SIDE + 0.001 }] };

  it("lets the piece beyond the cut fall and keeps the held one", () => {
    const { frames, rims, cut } = solve({ ...held, worn: { ...held.worn, cuts: [slit] } }, free(steps, edge));
    assert.ok(cut);
    const { topology, domain } = cut;
    assert.equal(domain.mass.length, CORNERS + 3);
    assert.equal(domain.rest.length, 3 * domain.mass.length);
    assert.ok(frames.every((frame) => frame.length === domain.rest.length));
    // Whole at first: a new particle lies where the cloth that it comes from does.
    for (let i: number = CORNERS; i < domain.mass.length; ++i)
      assert.ok(frames[0]!.some((_, k) => k % 3 === 0 && k < 3 * CORNERS &&
        [0, 1, 2].every((axis) => frames[0]![k + axis] === frames[0]![3 * i + axis])));
    const left: Set<number> = new Set();
    for (let i: number = 0; i < topology.indices.length; i += 3) {
      const face = topology.indices.slice(i, i + 3);
      if (face.some((draw) => topology.flat[draw]!.x === 0)) for (const draw of face) left.add(topology.particles[draw]!);
    }
    const last = frames.at(-1)!;
    const beyond = domain.mass.flatMap((_, i) => left.has(i) ? [] : [last[3 * i + 1]!]);
    assert.equal(left.size, 6);
    for (const particle of left) assert.ok(last[3 * particle + 1]! > -SIDE, `${last[3 * particle + 1]}`);
    // At least the fall from rest over the time since the cut.
    const time: number = DT * (steps - 4);
    assert.ok(Math.max(...beyond) < -9.80665 * time * time / 2 * 0.9 + SIDE, `${beyond}`);
    assert.ok(rims.size === 0);
    assert.equal(topology.rims.length, 2);
    assert.ok(topology.rims.every(({ names }) => names.includes("cut/slit")));
  });

  it("refuses a cut that never meets the cloth", () => {
    const points = [{ x: 0.05, y: -0.001 }, { x: 0.05, y: 0.021 }];
    const result = replayGarment(held.domain, free(steps, edge), {
      ...held.worn, frames: free(steps).map(() => []), cuts: [{ ...slit, points }] });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path }) => path), ["worn.cuts[slit]"]);
  });
});

describe("replayGarment at rest", () => {
  it("lies on the ground without any drift until a hold moves it", () => {
    const steps: number = 40;
    const pulled: number = 34;
    const cloth = beside(squares([0.001], { dt: 0.05, gravity: 9.80665 }),
      [{ id: "ground", kind: "plane", normal: { x: 0, y: 1, z: 0 }, offset: 0 }], steps);
    const boundaries = free(steps).map((row) => row.step < pulled ? row : { ...row, anchors: [{
      particle: 0, position: { x: 0, y: 0.001 + 0.004 * (row.step - pulled), z: 0 } }] });
    const { frames } = solve(cloth, boundaries);
    for (let step: number = pulled - 8; step < pulled; ++step) assert.deepEqual(frames[step], frames[pulled - 1]);
    for (let i: number = 1; i < frames[0]!.length; i += 3) assert.ok(frames[pulled - 1]![i]! > 0.0005);
    assert.ok(nclose(frames.at(-1)![1]!, 0.001 + 0.004 * (steps - pulled), 1e-9));
    assert.ok(frames.at(-1)![3 * (CORNERS - 1) + 1]! > 0.0005);
  });
});

describe("replayGarment in local air", () => {
  const blown = (streams: NonNullable<Motion.IWorn["aerodynamics"]>["streams"], shelter?: number, colliders: IAutoMovieMotionIndexedCloth["colliders"] = []): number => {
    const cloth = beside(squares([0]), colliders);
    const aerodynamics = { wind: { mean: { x: 0, y: 0, z: 0 } }, drag: 1.2, lift: 0, twoSided: true, streams, shelter };
    return solve({ ...cloth, worn: { ...cloth.worn, aerodynamics } }, free(10)).frames.at(-1)![3 * 4 + 1]!;
  };
  const fan = { origin: { x: SIDE / 2, y: -0.2, z: SIDE / 2 }, velocity: { x: 0, y: 4, z: 0 }, length: 1, radius: 0.1, fade: 0.2 };

  it("moves the cloth in a stream, and none outside it", () => {
    assert.ok(blown([fan]) > 0.01, `${blown([fan])}`);
    assert.equal(blown([{ ...fan, origin: { ...fan.origin, x: 1 } }]), 0);
  });

  it("shelters the cloth in the lee of a body as far as asked", () => {
    const ball: IAutoMovieMotionIndexedCloth["colliders"] = [{ id: "ball", kind: "sphere", center: { x: SIDE / 2, y: -0.08, z: SIDE / 2 }, radius: 0.05 }];
    const open: number = blown([fan], undefined, ball);
    const half: number = blown([fan], 0.5, ball);
    assert.ok(half < 0.7 * open && half > 0.2 * open, `${half} ${open}`);
    assert.ok(nclose(blown([fan], 1, ball), 0, 1e-6));
  });
});

describe("shrinkGarmentBody", () => {
  it("leaves the margin between a cube and a sheet beside it", () => {
    const indices: number[] = [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3];
    const points = Array.from({ length: 8 }, (_, i) => ({ x: i & 4 ? 1 : -1, y: i & 2 ? 1 : -1, z: i & 1 ? 1 : -1 }));
    const share = (x: number): number => shrinkGarmentBody({
      mesh: { points, indices }, xyz: Float64Array.from(points.flatMap(({ x, y, z }) => [x, y, z])), from: 0,
      centre: [0, 0, 0], cloth: Float64Array.from([x, 0, 0, x, 1, 0, x, 0, 1]), indices: [0, 1, 2], margin: 0.1,
    });
    assert.equal(share(2), 1);
    assert.ok(nclose(share(0.6), 0.5, 1e-12));
    assert.ok(share(0.05) < 0);
  });
});
