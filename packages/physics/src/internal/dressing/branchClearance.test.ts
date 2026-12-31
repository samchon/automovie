import assert from "node:assert/strict";

import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometryMeshInspectionOperations,
} from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";
import { test } from "vitest";

import { bounds } from "./bounds";
import { branchClearance } from "./branchClearance";

/** Corners round the drum. Its 80 triangles pass the 32 up to which a winding number needs no tree. */
const SIDES: number = 20;

const meshOf = (positions: number[], indices: number[]): IAutoMovieMesh =>
  ({ positions, normals: null, uvs: null, indices, skin: null });

/** A closed drum of radius 1 and height 2 round the origin. */
function drum(): IAutoMovieMesh {
  const positions: number[] = [0, -1, 0, 0, 1, 0];
  const indices: number[] = [];
  for (let i = 0; i < SIDES; ++i) {
    const turn: number = 2 * Math.PI * i / SIDES;
    positions.push(AutoMovieGeometryMath.cos(turn), -1, AutoMovieGeometryMath.sin(turn), AutoMovieGeometryMath.cos(turn), 1, AutoMovieGeometryMath.sin(turn));
    const [low, next]: [number, number] = [2 + 2 * i, 2 + 2 * ((i + 1) % SIDES)];
    indices.push(0, low, next, 1, next + 1, low + 1, low, low + 1, next + 1, low, next + 1, next);
  }
  return meshOf(positions, indices);
}

/** A small triangle at a place. */
const patch = (x: number): IAutoMovieMesh => meshOf([x, 0, 0, x + 0.1, 0, 0, x, 0.1, 0], [0, 1, 2]);

/** Count the reads of the coordinates of a mesh. */
function counted(mesh: IAutoMovieMesh): { readonly mesh: IAutoMovieMesh; readonly take: () => number } {
  let reads: number = 0;
  const positions: number[] = new Proxy(mesh.positions as number[], {
    get: (target, key, receiver): unknown => {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key, receiver) as unknown;
    },
  });
  return {
    mesh: { ...mesh, positions },
    take: (): number => {
      const count: number = reads;
      reads = 0;
      return count;
    },
  };
}

test("a layer is told to enter a closed solid, and neither an open one nor one that it lies beside", (): void => {
  const inspect = (closed: boolean, x: number): string[] => {
    const layer: IAutoMovieMesh = patch(x);
    return branchClearance([{ id: "tail", closed, mesh: drum() }])(layer, bounds(layer.positions), { maximum: 0 });
  };
  assert.deepEqual(inspect(true, 0.2), ["The layer enters tail."]);
  assert.deepEqual(inspect(false, 0.2), []);
  assert.deepEqual(inspect(true, 3), []);
  // Between a side of the drum and its corners, inside the bounds and outside the solid.
  const corner: IAutoMovieMesh = meshOf([0.9, 0, 0.9, 0.95, 0, 0.9, 0.9, 0.05, 0.9], [0, 1, 2]);
  assert.deepEqual(
    branchClearance([{ id: "tail", closed: true, mesh: drum() }])(corner, bounds(corner.positions), { maximum: 0 }), [],
  );
});

/** Count the binary64 elements allocated during a synchronous query. */
function allocations(run: () => void): number {
  const original: Float64ArrayConstructor = globalThis.Float64Array;
  let count: number = 0;
  globalThis.Float64Array = new Proxy(original, {
    construct(target, args, newTarget) {
      const array: Float64Array = Reflect.construct(target, args, newTarget);
      count += array.length;
      return array;
    },
  });
  try {
    run();
    return count;
  } finally {
    globalThis.Float64Array = original;
  }
}

test("the side of a point is read without preparing a winding number", (): void => {
  const layer: IAutoMovieMesh = patch(0.2);
  const source: IAutoMovieMesh = drum();
  const { mesh, take } = counted(source);
  const point: readonly number[] = Array.from(layer.positions.slice(0, 3));

  const check = branchClearance([{ id: "tail", closed: true, mesh }]);
  const found: string[] = check(layer, bounds(layer.positions), { maximum: 0 });
  const whole: number = take();
  assert.deepEqual(found, ["The layer enters tail."]);

  bounds(mesh.positions);
  const crossing: AutoMovieGeometryMeshCrossingQuery = AutoMovieGeometryMeshCrossingQuery.prepare(mesh);
  assert.equal(crossing.crosses(layer), false);
  const before: number = take();
  const classify = AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery(mesh, true);
  assert.equal(classify(point).inside, true);
  const side: number = take();
  assert.equal(whole, before + side);
  // One scan for scale and at most one XYZ read per indexed corner.
  assert.ok(side <= mesh.positions.length + 3 * mesh.indices!.length);

  // Only the first corner touches the cap. A side query needs no winding
  // number even there, where the full reader must prepare the tree.
  const cap: number[] = [0, 1, 0];
  const touch: IAutoMovieMesh = meshOf([...cap, 0, 2, 0, 1, 2, 0], [0, 1, 2]);
  const box = bounds(touch.positions);
  const baseline: number = allocations(() => assert.equal(crossing.crosses(touch), false));
  assert.equal(allocations(() => {
    assert.deepEqual(check(touch, box, { maximum: 0 }), []);
    assert.deepEqual(classify(cap), { surface: true, inside: false });
  }), baseline);
  assert.equal(take(), 0);

  const full = AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery(mesh);
  assert.equal(take(), side);
  assert.equal(allocations(() => assert.equal(full(point).inside, true)), 0);
  assert.equal(take(), 0);

  // The first full surface query needs positions and directions for all
  // distinct vertices. Both come from the triangles saved at preparation.
  const expected = AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery(drum())(cap);
  assert.equal(expected.surface, true);
  assert.equal(expected.inside, false);
  source.positions.fill(100);
  const contact = (): void => assert.deepEqual(full(cap), expected);
  assert.ok(allocations(contact) >= 2 * mesh.positions.length);
  assert.equal(take(), 0);
  assert.equal(allocations(contact), 0);
  assert.equal(take(), 0);
});
