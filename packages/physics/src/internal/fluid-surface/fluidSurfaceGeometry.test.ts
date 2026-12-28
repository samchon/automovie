import {
  AutoMovieGeometryPrimitiveMeshingOperations,
  AutoMovieGeometryVectorsOperations,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
  IAutoMovieFluidSurface,
} from "@automovie/interface";

import { simulateFluidDomain } from "../fluid-solver/simulateFluidDomain";
import { fluidDomain } from "../test/motions/fluidDomain";
import { fluidSurfaceGeometry } from "./fluidSurfaceGeometry";

/** A flat 2 x 2 pond of 2 m cells from origin (0, 1, 0) over a level bed. */
const pond: IAutoMovieFluidDomain = {
  version: 1,
  id: "pond",
  units: "meter",
  grid: { columns: 2, rows: 2, cellX: 2, cellZ: 2, origin: { x: 0, y: 1, z: 0 } },
  solver: {
    fixedStepDuration: 0.1,
    gravity: 10,
    drag: 0,
    dryDepth: 0.01,
    referenceDepth: 1,
    maxSteps: 10,
  },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0, 0, 0, 0],
  depth: [0.5, 0.5, 0.5, 0.5],
  solid: [false, false, false, false],
  sources: [],
  drains: [],
  emitters: [],
};

function still(depth: number[], domain: string = "pond"): IAutoMovieFluidState {
  return {
    domain,
    step: 4,
    time: 0.4,
    depth,
    velocityX: [0, 2, 0, 0, 0, 0],
    velocityZ: [0, 0, 0, 0, 0, 0],
    volume: 0,
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
  };
}

test("draws a continuous flat surface across the cell corners and averages their flow", (): void => {
  const surface: IAutoMovieFluidSurface = fluidSurfaceGeometry({
    domain: pond,
    state: still([0.5, 0.5, 0.5, 0.5]),
  });
  assert.equal(surface.domain, "pond");
  assert.equal(surface.step, 4);
  assert.deepEqual(surface.mesh.positions, [
    0, 1.5, 0, 2, 1.5, 0, 4, 1.5, 0,
    0, 1.5, 2, 2, 1.5, 2, 4, 1.5, 2,
    0, 1.5, 4, 2, 1.5, 4, 4, 1.5, 4,
  ]);
  assert.deepEqual(surface.mesh.normals, [
    0, 1, 0, 0, 1, 0, 0, 1, 0,
    0, 1, 0, 0, 1, 0, 0, 1, 0,
    0, 1, 0, 0, 1, 0, 0, 1, 0,
  ]);
  assert.deepEqual(surface.mesh.uvs, [
    0, 0, 0.5, 0, 1, 0, 0, 0.5, 0.5, 0.5, 1, 0.5, 0, 1, 0.5, 1, 1, 1,
  ]);
  assert.deepEqual(surface.mesh.indices, [
    0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5,
    3, 6, 4, 4, 6, 7, 4, 7, 5, 5, 7, 8,
  ]);
  assert.deepEqual(surface.bounds, { min: { x: 0, y: 1.5, z: 0 }, max: { x: 4, y: 1.5, z: 4 } });
  // The two cells beside face 2 each carry velocity 1, the opposite row is still.
  assert.deepEqual(surface.flow, [1, 0, 1, 0, 1, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0, 0, 0, 0, 0]);
});

test("omits the dry cell at the threshold without lowering the neighboring surface", (): void => {
  const surface: IAutoMovieFluidSurface = fluidSurfaceGeometry({
    domain: pond,
    state: still([0.5, 0.01, 0.5, 0.5]),
  });
  assert.deepEqual(surface.mesh.indices, [
    0, 3, 1, 1, 3, 4, 3, 6, 4, 4, 6, 7, 4, 7, 5, 5, 7, 8,
  ]);
  assert.deepEqual(surface.bounds, { min: { x: 0, y: 1.5, z: 0 }, max: { x: 4, y: 1.5, z: 4 } });
});

test("refuses a state of another domain", () => {
  assert.throws(
    () => fluidSurfaceGeometry({ domain: pond, state: still([0.5, 0.5, 0.5, 0.5], "lake") }),
    { message: 'fluid domain "pond" cannot draw a surface from a state of "lake"' },
  );
});

describe("pools of half-metre cells at origin (2, 1, -3)", () => {
  const pool = (columns: number, rows: number, bed: number[], depth: number[], solid?: boolean[]): IAutoMovieFluidDomain =>
    fluidDomain({
      id: "reflecting-pool",
      grid: { columns, rows, cellX: 0.5, cellZ: 0.5, origin: { x: 2, y: 1, z: -3 } },
      solver: { fixedStepDuration: 0.015625, gravity: 8, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 5_000 },
      bed,
      depth,
      solid: solid ?? new Array<boolean>(columns * rows).fill(false),
    });
  const surfaceAt = (domain: IAutoMovieFluidDomain, step: number): IAutoMovieFluidSurface => fluidSurfaceGeometry({ domain, state: simulateFluidDomain(domain, step) });
  const triple = (values: ArrayLike<number>, vertex: number): number[] => [0, 1, 2].map((k: number): number => values[vertex * 3 + k]!);
  const near = (actual: readonly number[], expected: readonly number[], tolerance: number): void =>
    assert.ok(actual.every((value: number, i: number): boolean => Math.abs(value - expected[i]!) <= tolerance), `${actual} vs ${expected}`);

  test("carries the hand-computed normal of a surface rising 0.5 per metre along x at interior vertices", () => {
    const bed: number[] = Array.from({ length: 12 }, (_: unknown, k: number): number => (k % 4) * 0.25);
    const slope: IAutoMovieFluidSurface = surfaceAt(pool(4, 3, bed, new Array<number>(12).fill(0.5)), 0);
    for (const vertex of [7, 12]) near(triple(slope.mesh.normals!, vertex), [-0.5 / Math.sqrt(1.25), 1 / Math.sqrt(1.25), 0], 1e-12);
  });

  test("keeps a drained basin's lattice with no triangles or bounds and draws an isolated wet cell", () => {
    const nothing: IAutoMovieFluidSurface = surfaceAt(pool(4, 4, new Array<number>(16).fill(0), new Array<number>(16).fill(0)), 0);
    assert.deepEqual([nothing.mesh.indices ?? [], nothing.bounds, nothing.mesh.positions.length], [[], null, 75]);
    const alone: IAutoMovieFluidSurface = surfaceAt(pool(1, 1, [0], [0.5]), 0);
    assert.deepEqual([alone.mesh.indices ?? [], alone.mesh.positions.length], [[0, 2, 1, 1, 2, 3], 12]);
    near(triple(alone.mesh.normals!, 0), [0, 1, 0], 1e-12);
    assert.deepEqual(alone.mesh.uvs, [0, 0, 1, 0, 0, 1, 1, 1]);
  });

  test("omits a towering interior pier and keeps every surrounding triangle at the fluid level", () => {
    const solid: boolean[] = new Array<boolean>(16).fill(false);
    solid[5] = true;
    const depth: number[] = new Array<number>(16).fill(0.5);
    depth[5] = 0;
    const bed: number[] = new Array<number>(16).fill(0);
    bed[5] = 100;
    const around: IAutoMovieFluidSurface = surfaceAt(pool(4, 4, bed, depth, solid), 0);
    const indices: number[] = Array.from(around.mesh.indices!);
    assert.equal(indices.length, 6 * 15);
    for (let triangle: number = 0; triangle < indices.length; triangle += 3) {
      const corners: number[][] = indices.slice(triangle, triangle + 3).map((vertex: number): number[] => triple(around.mesh.positions, vertex));
      const x: number = (corners[0]![0]! + corners[1]![0]! + corners[2]![0]!) / 3;
      const z: number = (corners[0]![2]! + corners[1]![2]! + corners[2]![2]!) / 3;
      // The pier is cell (1, 1): x in [2.5, 3] and z in [-2.5, -2].
      assert.ok(x <= 2.5 || x >= 3 || z <= -2.5 || z >= -2);
      for (const corner of corners) near([corner[1]!], [1.5], 1e-12);
    }
  });

  test("averages the face velocities of the wet cells around each vertex of a simulated slosh", () => {
    const moving: IAutoMovieFluidDomain = pool(4, 4, new Array<number>(16).fill(0), [0.5, 0.5, 0.25, 0.25, 0.5, 0.5, 0.25, 0.25, 0.5, 0.5, 0.25, 0.25, 0.5, 0.5, 0.25, 0.25]);
    const state: IAutoMovieFluidState = simulateFluidDomain(moving, 20);
    const flowing: IAutoMovieFluidSurface = fluidSurfaceGeometry({ domain: moving, state });
    for (let vertex: number = 0; vertex < 25; ++vertex) {
      const row: number = Math.floor(vertex / 5);
      const column: number = vertex % 5;
      let xSum: number = 0;
      let zSum: number = 0;
      let faces: number = 0;
      for (const r of [row - 1, row])
        for (const c of [column - 1, column]) {
          if (r < 0 || r >= 4 || c < 0 || c >= 4) continue;
          const cell: number = r * 4 + c;
          if (state.depth[cell]! <= moving.solver.dryDepth) continue;
          xSum += state.velocityX[r * 5 + c]! + state.velocityX[r * 5 + c + 1]!;
          zSum += state.velocityZ[cell]! + state.velocityZ[cell + 4]!;
          faces += 2;
        }
      near(flowing.flow.slice(vertex * 2, vertex * 2 + 2), [xSum / Math.max(1, faces), zSum / Math.max(1, faces)], 1e-12);
    }
    assert.ok(flowing.flow.some((value: number): boolean => value !== 0));
    assert.equal(flowing.step, 20);
  });
});

test("covers every wet cell to its outer edges, including singleton axes", (): void => {
  for (const [columns, rows] of [[1, 1], [2, 1], [1, 3], [3, 3]] as const) {
    const cells: number = columns * rows;
    const depth: number[] = new Array<number>(cells).fill(0.5);
    const surface: IAutoMovieFluidSurface = fluidSurfaceGeometry({
      domain: {
        ...pond,
        grid: { ...pond.grid, columns, rows },
        bed: new Array<number>(cells).fill(0),
        depth,
        solid: new Array<boolean>(cells).fill(false),
      },
      state: {
        ...still(depth),
        velocityX: new Array<number>((columns + 1) * rows).fill(0),
        velocityZ: new Array<number>(columns * (rows + 1)).fill(0),
      },
    });
    assert.equal(surface.mesh.indices!.length, 6 * cells);
    assert.deepEqual(surface.bounds, {
      min: { x: 0, y: 1.5, z: 0 },
      max: { x: 2 * columns, y: 1.5, z: 2 * rows },
    });
  }
});

test("direct grid normals match general vertexNormals on sloped partial-wet mesh with solid pier", (): void => {
  const columns: number = 6;
  const rows: number = 6;
  const cells: number = columns * rows;
  const bed: number[] = Array.from({ length: cells }, (_, i) => {
    const r: number = Math.floor(i / columns);
    const c: number = i % columns;
    return 0.1 * c + 0.05 * r + 0.03 * ((c * r) % 4);
  });
  const solid: boolean[] = new Array<boolean>(cells).fill(false);
  solid[14] = true;
  solid[15] = true;
  const depth: number[] = Array.from({ length: cells }, (_, i) => {
    if (solid[i]) return 0;
    const r: number = Math.floor(i / columns);
    const c: number = i % columns;
    return r === 0 && c === 0 ? 0 : 0.25 + 0.08 * ((c + 2 * r) % 5);
  });
  const domain: IAutoMovieFluidDomain = fluidDomain({
    id: "sloped-parity",
    grid: { columns, rows, cellX: 0.75, cellZ: 0.5, origin: { x: -1, y: 0.5, z: 2 } },
    solver: { fixedStepDuration: 0.015625, gravity: 9.81, drag: 0.2, dryDepth: 0.01, referenceDepth: 1, maxSteps: 100 },
    bed,
    depth,
    solid,
  });
  const state: IAutoMovieFluidState = simulateFluidDomain(domain, 4);
  const surface: IAutoMovieFluidSurface = fluidSurfaceGeometry({ domain, state });
  const expected: number[] = AutoMovieGeometryPrimitiveMeshingOperations.vertexNormals(
    surface.mesh.positions,
    surface.mesh.indices!,
    AutoMovieGeometryVectorsOperations.UP,
  );
  assert.equal(surface.mesh.normals!.length, expected.length);
  for (let i: number = 0; i < expected.length; ++i) {
    assert.ok(
      Math.abs(surface.mesh.normals![i]! - expected[i]!) <= 1e-12,
      `normal[${i}] mismatch: ${surface.mesh.normals![i]} vs ${expected[i]}`,
    );
  }
});
