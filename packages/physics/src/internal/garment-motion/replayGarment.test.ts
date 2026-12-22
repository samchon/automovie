import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryPhysics,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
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

  /** A closed limb of 32 sides below the rim that holds the sleeve, thicker by a bulge at its middle. */
  function calf(bulge: number): { indices: number[]; xyz: Float64Array; least: number } {
    const [sides, rings, thin]: [number, number, number] = [32, 13, 0.085];
    const xyz: number[] = [];
    const indices: number[] = [];
    for (let row: number = 0; row < rings; ++row) {
      const t: number = row / (rings - 1);
      const radius: number = thin + bulge * Math.sin(Math.PI * t) ** 2;
      for (let i: number = 0; i < sides; ++i) {
        const angle: number = -2 * Math.PI * i / sides;
        xyz.push(radius * Math.cos(angle), 0.26 * t - 0.15, radius * Math.sin(angle));
        const [a, b] = [row * sides + i, row * sides + (i + 1) % sides];
        if (row < rings - 1) indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
    const [low, high] = [xyz.length / 3, xyz.length / 3 + 1];
    xyz.push(0, -0.15, 0, 0, 0.11, 0);
    for (let i: number = 0; i < sides; ++i) {
      const [a, b] = [i, (i + 1) % sides];
      indices.push(low, b, a, high, (rings - 1) * sides + a, (rings - 1) * sides + b);
    }
    return { indices, xyz: Float64Array.from(xyz), least: (thin + bulge) * Math.cos(Math.PI / sides) };
  }

  /** Move a sleeve whose wearer bears it with a drawn skin that swells by a bulge at each boundary. */
  function swell(bulges: readonly number[], deviation: number, approach: readonly number[] = [0]): ReturnType<typeof replayGarment> {
    // The rigid limb stands far wider than the cloth, and only the air would meet it.
    const { domain, worn } = sleeve(0.2);
    const boundaries = bulges.map((_, step) => ({ step, capsules: [], anchors: domain.anchors.map(({ particle, binding }) => {
      assert.ok(binding?.kind === "actor-bone");
      return { particle, position: binding.offset };
    }) }));
    return replayGarment(domain, boundaries, { ...worn, approach: [limb(0)], frames: bulges.map(() => limb(0)), skin: {
      indices: calf(0).indices, deviation,
      approach: approach.map((bulge) => calf(bulge).xyz), frames: bulges.map((bulge) => calf(bulge).xyz),
    } });
  }

  it("presses the cloth out with the drawn skin as it swells, and leaves the solids of that wearer to the air", () => {
    const bulges: number[] = Array.from({ length: 9 }, (_, step) => 0.002 * step);
    const result = swell(bulges, 0.0005);
    assert.ok(result.success, JSON.stringify(result));
    const middle = (frame: Float64Array): number => {
      let least: number = Infinity;
      for (let i: number = 0; i < frame.length; i += 3)
        if (Math.abs(frame[i + 1]! + 0.02) < 0.02) least = Math.min(least, Math.hypot(frame[i]!, frame[i + 2]!));
      return least;
    };
    // The clearance less what the coarser drawing may leave the skin by.
    const last = bulges.at(-1)!;
    const most: number = middle(result.value.frames.at(-1)!);
    assert.ok(most > calf(last).least + 0.0015, `${most}`);
    assert.ok(most > RADIUS, `${most}`);
    assert.ok(middle(result.value.frames[0]!) < most);
  });

  it("refuses a drawn skin that misses a pose", () => {
    const result = swell([0], 0.0005, [0, 0]);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path }) => path), ["worn.skin"]);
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

/** Stiffness of a hold's spring in particle masses per squared step, as `pinGarmentParticles` has it. */
const SPRING: number = 100;

/**
 * Farthest that the only hold of a cloth above the ground gives way at the last frame.
 *
 * The inner forces of the cloth cancel and the ground only pushes, so the hold bears at most the weight of
 * the cloth and the force of its mean acceleration. The solve leaves a contact open by a thousandth of
 * the longest way of a step, which counts as so much more way of the whole cloth.
 */
function lag(masses: readonly number[], held: number, frames: readonly Float64Array[], dt: number): number {
  const total: number = masses.reduce((a, b) => a + b, 0);
  const [now, last, prior] = [frames.at(-1)!, frames.at(-2)!, frames.at(-3)!];
  const height = (frame: Float64Array): number => masses.reduce((sum, mass, i) => sum + mass * frame[3 * i + 1]!, 0) / total;
  const way: number = Math.max(...masses.map((_, i) =>
    Math.hypot(...[0, 1, 2].map((axis) => now[3 * i + axis]! - last[3 * i + axis]!))));
  return total / (SPRING * masses[held]!) *
    (9.80665 * dt * dt + height(now) - 2 * height(last) + height(prior) + 0.001 * way);
}

/**
 * Farthest that a hold gives way to the cloth around it at a frame, by the balance of the held particle.
 *
 * A face pulls a corner by at most its stress times half the opposite side. The stress is the modulus times the
 * Green strain `(F'F - 1) / 2` of the face, times its stretch. A step ends on a strain that is exact to one
 * percent, which is added. The particle's weight and acceleration do the rest.
 */
function give(
  { topology: { flat, indices, particles, masses }, fabric: { warp, weft } }: Motion.IWorn,
  held: number, frames: readonly Float64Array[], step: number, dt: number,
): number {
  const at = (frame: Float64Array, particle: number) =>
    ({ x: frame[3 * particle]!, y: frame[3 * particle + 1]!, z: frame[3 * particle + 2]! });
  const frame: Float64Array = frames[step]!;
  let pull: number = 0;
  for (let i: number = 0; i < indices.length; i += 3) {
    const corners: number[] = indices.slice(i, i + 3);
    const own: number = corners.findIndex((corner) => particles[corner] === held);
    if (own < 0) continue;
    const [o, a, b] = [0, 1, 2].map((k) => corners[(own + k) % 3]!);
    const [p, q] = [a!, b!].map((one) => ({ x: flat[one]!.x - flat[o!]!.x, y: flat[one]!.y - flat[o!]!.y }));
    const [P, Q] = [a!, b!].map((one) => V.subtract(at(frame, particles[one]!), at(frame, held)));
    const area: number = p!.x * q!.y - p!.y * q!.x;
    const across = V.scale(V.addScaled(V.scale(P!, q!.y), Q!, -p!.y), 1 / area);
    const along = V.scale(V.addScaled(V.scale(Q!, p!.x), P!, -q!.x), 1 / area);
    const strain: number = 0.01 + Math.hypot(V.dot(across, across) - 1, V.dot(along, along) - 1,
      Math.SQRT2 * V.dot(across, along)) / 2;
    pull += Math.max(warp, weft) * strain * Math.sqrt(1 + 2 * strain) * Math.hypot(p!.x - q!.x, p!.y - q!.y) / 2;
  }
  const [last, prior] = [frames[Math.max(0, step - 1)]!, frames[Math.max(0, step - 2)]!];
  const turn: number = V.length(V.addScaled(V.add(at(frame, held), at(prior, held)), at(last, held), -2));
  return ((pull / masses[held]! + 9.80665) * dt * dt + turn) / SPRING;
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
    assert.ok(Math.max(...beyond) < -9.80665 * time * time / 2 * 0.9 + SIDE, JSON.stringify(beyond));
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

describe("replayGarment around two legs", () => {
  const [ROUND, TALL, LEG, SHOE]: [number, number, number, number] = [24, 6, 0.04, 0.05];
  const LENGTH: number = 0.4;

  /** A closed skirt about two legs that hang from the hips, each with a shoe at its end. */
  function skirt(): ReturnType<typeof squares> {
    const base = sleeve(LEG);
    const flat: { x: number; y: number }[] = [];
    const particles: number[] = [];
    const indices: number[] = [];
    const rest: number[] = [];
    // An ellipse of cloth, wide enough for the legs side by side and drawn a little apart.
    const ring = Array.from({ length: ROUND }, (_, i) => {
      const angle: number = -2 * Math.PI * i / ROUND;
      return { x: 0.2 * Math.cos(angle), z: 0.13 * Math.sin(angle) };
    });
    const stations: number[] = [0];
    for (let i: number = 0; i < ROUND; ++i) {
      const [a, b] = [ring[i]!, ring[(i + 1) % ROUND]!];
      stations.push(stations[i]! + Math.hypot(a.x - b.x, a.z - b.z));
    }
    for (let row: number = 0; row <= TALL; ++row)
      for (let i: number = 0; i <= ROUND; ++i) {
        const y: number = LENGTH * row / TALL;
        flat.push({ x: stations[i]!, y });
        particles.push(row * ROUND + i % ROUND);
        if (i === ROUND) continue;
        rest.push(ring[i]!.x, y - LENGTH, ring[i]!.z);
        if (row === TALL) continue;
        const a: number = row * (ROUND + 1) + i;
        const b: number = a + ROUND + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    const count: number = rest.length / 3;
    const topology: IAutoMovieGarmentTopology = { ...base.worn.topology, flat, particles, indices, panels: flat.map(() => "sheet"),
      masses: Array.from({ length: count }, () => fabric.density * stations[ROUND]! * LENGTH / count) };
    const capsule = (radius: number, halfLength: number, y: number, z: number) => ({ id: String(radius), material: "",
      kind: "capsule" as const, radius, halfLength, transform: { position: { x: 0, y, z }, rotation: upright } });
    return {
      domain: { ...base.domain, rest, mass: [...topology.masses], indices: indices.map((i) => particles[i]!), rims: {},
        solver: { ...base.domain.solver, maxSteps: 40 },
        anchors: Array.from({ length: ROUND }, (_, i) => {
          const particle: number = TALL * ROUND + i;
          return { id: String(i), particle, position: { x: rest[3 * particle]!, y: 0, z: rest[3 * particle + 2]! } };
        }) },
      worn: { ...base.worn, topology, approach: [], frames: [], solids: [
        { id: "hips", parent: null, shapes: [] },
        ...["leftLeg", "rightLeg"].map((id) => ({ id, parent: "hips",
          shapes: [capsule(LEG, 0.16, -0.2, 0), { ...capsule(SHOE, 0.02, -0.38, 0.02), id: "shoe" }] })),
      ] },
    };
  }

  /** The legs swung about the hips by an angle each, in opposite directions along Z. */
  function stride(angle: number): IAutoMovieRigidTransform[] {
    return [0, 1, -1].map((side) => ({ position: { x: 0.1 * side, y: 0, z: 0 },
      rotation: { x: -Math.sin(side * angle / 2), y: 0, z: 0, w: Math.cos(angle / 2) } }));
  }

  it("never lets a shoe through the hem between two clear strides, and leaves the waist where it is", () => {
    const { domain, worn } = skirt();
    const steps: number = 30;
    // From one stride to the opposite one, past both legs side by side.
    const angles: number[] = Array.from({ length: steps + 1 }, (_, step) => 0.3 * Math.cos(Math.PI * step / steps));
    const boundaries = free(steps, domain.anchors.map(({ particle, position }) => ({ particle, position: position! })));
    const result = replayGarment(domain, boundaries, { ...worn, frames: angles.map(stride),
      approach: Array.from({ length: 7 }, (_, i) => stride(angles[0]! * i / 6)) });
    assert.ok(result.success, JSON.stringify(result));
    const { frames } = result.value;
    let left: boolean = false;
    for (const [step, frame] of frames.entries()) {
      const pose = stride(angles[step]!);
      for (const [i, { shapes }] of worn.solids.entries()) for (const shape of shapes) {
        const distance = AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(shape)(pose[i]!);
        for (let k: number = 0; k < domain.indices.length; ++k) {
          const [a, b] = [domain.indices[k]!, domain.indices[k % 3 === 2 ? k - 2 : k + 1]!]
            .map((particle) => ({ x: frame[3 * particle]!, y: frame[3 * particle + 1]!, z: frame[3 * particle + 2]! }));
          // The solver's mesh lies around the round shape, so the shape is at least as far as the mesh.
          assert.ok(distance(a!, b!) > worn.clearance,`${step} ${worn.solids[i]!.id}/${shape.id}: ${distance(a!, b!)}`);
        }
      }
      for (const { particle, position } of domain.anchors) {
        const away: number = Math.hypot(frame[3 * particle]! - position!.x, frame[3 * particle + 1]! - position!.y,
          frame[3 * particle + 2]! - position!.z);
        const most: number = give(worn, particle, frames, step, DT);
        assert.ok(away < most, `${step} ${particle}: ${away} ${most}`);
      }
      // The hem stays one loop about both shoes and the middle between them, seen from above.
      const shoes = [1, 2].map((leg) => Rigid.preparePoint(pose[leg]!)(worn.solids[leg]!.shapes[1]!.transform.position));
      for (const { x, z } of [...shoes, V.mean(shoes)]) {
        let turn: number = 0;
        for (let i: number = 0; i < ROUND; ++i) {
          const [a, b] = [i, (i + 1) % ROUND].map((particle) => [frame[3 * particle]! - x, frame[3 * particle + 2]! - z] as const);
          turn += Math.atan2(a![0] * b![1] - a![1] * b![0], a![0] * b![0] + a![1] * b![1]);
        }
        assert.equal(Math.round(turn / (2 * Math.PI)), -1, `${step}: ${x} ${z}`);
      }
      // None of it passes between them, so no edge of the hem crosses the line from one shoe to the other. The hem
      // is longer than the way around both shoes, so its slack may still fold in toward that line.
      const [from, to] = shoes;
      const side = (a: { x: number; z: number }, b: { x: number; z: number }, c: { x: number; z: number }): number =>
        Math.sign((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x));
      for (let i: number = 0; i < ROUND; ++i) {
        const [a, b] = [i, (i + 1) % ROUND].map((particle) => ({ x: frame[3 * particle]!, z: frame[3 * particle + 2]! }));
        assert.ok(side(from!, to!, a!) === side(from!, to!, b!) || side(a!, b!, from!) === side(a!, b!, to!), `${step} ${i}`);
      }
      for (let i: number = 0; i < ROUND; ++i) left ||=Math.abs(frame[3 * i + 2]! - domain.rest[3 * i + 2]!) > 0.01;
    }
    // The strides are wide enough to move the hem at all.
    assert.ok(left);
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
    const below: number = 0.001 + 0.004 * (steps - pulled) - frames.at(-1)![1]!;
    const most: number = lag(cloth.domain.mass, 0, frames, 0.05);
    assert.ok(below > 0 && below <= most, `${below} ${most}`);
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
