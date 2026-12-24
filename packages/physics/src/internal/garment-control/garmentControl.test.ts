import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentControl,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieSoftBodyBoundarySample,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMoviePhysicsGarmentMotion as Motion } from "../../garment/AutoMoviePhysicsGarmentMotion";
import { replayGarment } from "../garment-motion/replayGarment";
import { certifyGarmentControl } from "./certifyGarmentControl";

const fabric: IAutoMovieGarmentFabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
};
const [SIDE, FINE, STEPS, DT, HEIGHT]: [number, number, number, number, number] = [0.04, 4, 8, 0.01, 0.02];

/** A square piece in even cells, each cut from its second to its third corner. */
function grid(cells: number): IAutoMovieGarmentTopology {
  const flat = Array.from({ length: (cells + 1) ** 2 }, (_, i) =>
    ({ x: SIDE * Math.floor(i / (cells + 1)) / cells, y: SIDE * (i % (cells + 1)) / cells }));
  const indices: number[] = [];
  for (let i: number = 0; i < cells; ++i)
    for (let j: number = 0; j < cells; ++j) {
      const a: number = (cells + 1) * i + j;
      indices.push(a, a + cells + 1, a + 1, a + 1, a + cells + 1, a + cells + 2);
    }
  const masses: number[] = flat.map(() => 0);
  for (const corner of indices) masses[corner]! += fabric.density * (SIDE / cells) ** 2 / 6;
  return { flat, indices, masses, panels: flat.map(() => "sheet"), particles: flat.map((_, i) => i), seams: [], rims: [] };
}

/** Where the corners of one grid lie on another. */
function places(from: number, onto: number): IAutoMovieGarmentControl.IPlace[] {
  return grid(from).flat.map(({ x, y }) => {
    const [s, t] = [x / SIDE * onto, y / SIDE * onto];
    const [i, j] = [Math.min(onto - 1, Math.floor(s + 1e-9)), Math.min(onto - 1, Math.floor(t + 1e-9))];
    const [u, v] = [s - i, t - j];
    const a: number = (onto + 1) * i + j;
    const b: number = a + onto + 1;
    const rows: [number, number][] = u + v <= 1 + 1e-9 ? [[a, 1 - u - v], [b, u], [a + 1, v]]
      : [[a + 1, 1 - u], [b, 1 - v], [b + 1, u + v - 1]];
    const kept = rows.filter(([, weight]) => weight > 1e-9);
    return { particles: kept.map(([particle]) => particle), weights: kept.map(([, weight]) => weight) };
  });
}

const control: IAutoMovieGarmentControl = {
  spacing: SIDE / 2, topology: grid(FINE / 2), shown: places(FINE, FINE / 2), taken: places(FINE / 2, FINE),
};

/** A level sheet of the fine grid above the ground, held by the given particles. */
function hang(held: readonly number[]): { domain: IAutoMovieMotionIndexedCloth; worn: Motion.IWorn; boundaries: IAutoMovieSoftBodyBoundarySample[] } {
  const topology = grid(FINE);
  const at = (particle: number) => ({ x: topology.flat[particle]!.x, y: HEIGHT, z: topology.flat[particle]!.y });
  return {
    domain: {
      type: "indexed-cloth", version: 1, id: "sheet", units: "meter", mass: [...topology.masses], indices: [...topology.indices],
      rest: topology.flat.flatMap(({ x, y }) => [x, HEIGHT, y]), rims: {}, states: [], wind: null, selfCollision: true,
      colliders: [{ id: "ground", kind: "plane", normal: { x: 0, y: 1, z: 0 }, offset: 0 }],
      anchors: held.map((particle) => ({ id: String(particle), particle, position: at(particle) })),
      solver: { fixedStepDuration: DT, gravity: { x: 0, y: -9.80665, z: 0 }, drag: 0, iterations: 1, referenceSpeed: 1,
        maxSteps: STEPS, stretchCompliance: 0 },
    },
    boundaries: Array.from({ length: STEPS + 1 }, (_, step) => ({ step, capsules: [],
      anchors: held.map((particle) => ({ particle, position: at(particle) })) })),
    worn: { wearer: "a", topology, pattern: { panels: [{ id: "sheet", grain: { x: 1, y: 0 }, edges: [] }] }, fabric,
      stretch: 0.1, clearance: 0.002, solids: [], approach: [[]], frames: Array.from({ length: STEPS + 1 }, () => []) },
  };
}

/** The particles along the first side. */
const EDGE: readonly number[] = Array.from({ length: FINE + 1 }, (_, i) => i);

/** Solve one motion in full and by the coarser mesh, and compare them. */
function certify(
  domain: IAutoMovieMotionIndexedCloth,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
  worn: Parameters<typeof certifyGarmentControl>[2],
): ReturnType<typeof certifyGarmentControl> {
  const full = replayGarment(domain, boundaries, worn);
  const shown = Motion.replay(domain, boundaries, worn);
  assert.ok(full.success && shown.success, JSON.stringify([full, shown]));
  return certifyGarmentControl(domain, boundaries, worn, full.value, shown.value);
}

describe("a garment shown by a coarser mesh", () => {
  it("hangs as the full solve does, within a certified drift", () => {
    const { domain, boundaries, worn } = hang(EDGE);
    const result = certify(domain, boundaries, { ...worn, control });
    assert.ok(result.success, JSON.stringify(result));
    const { drift: { mean, p95, maximum }, extension, intersections } = result.value;
    assert.ok(mean > 0 && mean <= p95 && p95 <= maximum, JSON.stringify(result.value));
    // Free fall over this time is more than the side's half. The coarse sheet follows within a tenth of the side.
    assert.ok(maximum < 0.1 * SIDE, `${maximum}`);
    assert.ok(extension < 0.1, `${extension}`);
    assert.equal(intersections, 0);
  });

  it("gives the garment's own particles, the held ones at their holds", () => {
    const { domain, boundaries, worn } = hang(EDGE);
    const result = Motion.replay(domain, boundaries, { ...worn, control });
    assert.ok(result.success, JSON.stringify(result));
    for (const frame of result.value.frames) {
      assert.equal(frame.length, domain.rest.length);
      for (const particle of EDGE) assert.deepEqual([...frame.slice(3 * particle, 3 * particle + 3)], domain.rest.slice(3 * particle, 3 * particle + 3));
    }
    assert.ok(result.value.frames.at(-1)!.at(-2)! < HEIGHT - 0.005);
    assert.ok(nclose(result.value.frames[0]!.at(-2)!, HEIGHT, 0.002));
  });

  it("counts the crossings of a transfer that carries the cloth through the ground", () => {
    const { domain, boundaries, worn } = hang(EDGE);
    const shown = control.shown.map((place, particle) => particle === domain.mass.length - 1
      ? { ...place, weights: place.weights.map((weight) => -weight) } : place);
    const result = certify(domain, boundaries, { ...worn, control: { ...control, shown } });
    assert.ok(result.success, JSON.stringify(result));
    assert.ok(result.value.intersections > 0);
    assert.ok(result.value.drift.maximum > HEIGHT);
  });

  it("refuses a hold that falls between its particles", () => {
    // The middle of the first cell is a corner of the fine grid alone.
    const { domain, boundaries, worn } = hang([FINE + 2]);
    const result = Motion.replay(domain, boundaries, { ...worn, control });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path }) => path), ["worn.control.spacing"]);
  });

  it("carries a hold whose border falls between its particles", () => {
    // The hold reaches in from the edge to a particle between two free coarse ones.
    const band: readonly number[] = [...EDGE, FINE + 2, 2 * (FINE + 1) + 1];
    const { domain, boundaries, worn } = hang(band);
    const result = Motion.replay(domain, boundaries, { ...worn, control });
    assert.ok(result.success, JSON.stringify(result));
    const last = result.value.frames.at(-1)!;
    for (const particle of band) assert.deepEqual([...last.slice(3 * particle, 3 * particle + 3)], domain.rest.slice(3 * particle, 3 * particle + 3));
    // A hold that does not touch the edge's stays one of its own.
    const apart = hang([...EDGE, 3 * (FINE + 1) + 1]);
    const refused = Motion.replay(apart.domain, apart.boundaries, { ...apart.worn, control });
    assert.ok(!refused.success);
    assert.match(refused.errors[0]!.reason, /the hold of 1 particles, the first being 16/u);
  });

  it("solves a cut garment in full", () => {
    const { domain, boundaries, worn } = hang(EDGE);
    const cuts: Motion.ICut[] = [{ type: "line", id: "slit", panel: "sheet", start: DT, end: 3 * DT,
      points: [{ x: 0.021, y: -0.001 }, { x: 0.019, y: SIDE + 0.001 }] }];
    const result = Motion.replay(domain, boundaries, { ...worn, cuts, control });
    const full = replayGarment(domain, boundaries, { ...worn, cuts });
    assert.ok(result.success && full.success, JSON.stringify([result, full]));
    assert.deepEqual(result.value.frames, full.value.frames);
  });
});
