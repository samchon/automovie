import type { IAutoMovieQuaternion, IAutoMovieRigSolid, IAutoMovieRigSolidMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearance } from "../../services/AutoMoviePhysicsClearance";
import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceSurface } from "./IClearanceSurface";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { belowSurface } from "./belowSurface";
import { buildSurfaceTree } from "./buildSurfaceTree";
import { collectSurfaceFrontier } from "./collectSurfaceFrontier";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { insideSurface } from "./insideSurface";
import { nearestSurfacePoint } from "./nearestSurfacePoint";
import { packTriangle } from "./packTriangle";
import { prepareClearanceReader } from "./prepareClearanceReader";
import { readSurfaceDistance } from "./readSurfaceDistance";
import { searchSurface } from "./searchSurface";
import { searchSurfaces } from "./searchSurfaces";
import { visitSurfaceCorners } from "./visitSurfaceCorners";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER_Z: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

function boxShell(x: number, y: number, z: number): IAutoMovieRigSolidMesh {
  return {
    kind: "mesh",
    id: "shell",
    material: "stone",
    closed: true,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
    positions: Float64Array.from({ length: 24 }, (_, index) =>
      [x, y, z][index % 3]! * ((index / 3) & (1 << (index % 3)) ? 1 : -1),
    ),
    indices: Uint32Array.from(
      [
        [0, 4, 6, 2],
        [1, 3, 7, 5],
        [0, 1, 5, 4],
        [2, 6, 7, 3],
        [0, 2, 3, 1],
        [4, 5, 7, 6],
      ].flatMap(([a = 0, b = 0, c = 0, d = 0]) => [a, b, c, a, c, d]),
    ),
  };
}

describe("Lazy surface BVH search and prepared clearance pruning", (): void => {
  test("a ball above a wide triangle keeps its perpendicular witnesses in either order", (): void => {
    const extent = 1e16;
    const transform = { position: { x: 0, y: 0, z: 0 }, rotation: STILL };
    const plate: IAutoMovieRigSolidMesh = {
      kind: "mesh", id: "plate", material: "stone", transform, closed: false,
      positions: Float64Array.of(-extent, -extent, 0, extent, -extent, 0, 0, extent, 0),
      indices: Uint32Array.of(0, 1, 2),
    };
    const ball: IAutoMovieRigSolid = { kind: "sphere", id: "ball", material: "stone", transform, radius: 0.25 };
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [ball, plate].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
    });
    assert.ok(prepared.success);
    const reader = prepareClearanceReader(prepared.value);
    const places = Float64Array.of(0.1, 0.2, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    for (const a of [0, 1]) {
      const hit = reader.readPair("apart", a, 1 - a, 0, places, 1);
      assert.ok(hit.exact);
      assert.equal(hit.distance, 0.75);
      assert.deepEqual(hit.pointA, { x: 0.1, y: 0.2, z: a === 0 ? 0.75 : 0 });
      assert.deepEqual(hit.pointB, { x: 0.1, y: 0.2, z: a === 0 ? 0 : 0.75 });
      assert.equal(hit.normal.z, a === 0 ? -1 : 1);
    }
  });

  test("a packed face competes before radius and signed depth decisions", (): void => {
    const e = 1e16;
    const wide = [-e, -e, 0, e, -e, 0, 0, e, 0];
    const other = [48, 68, -0.125, 52, 68, -0.125, 50, 72, -0.125];
    const { weights, spot } = createClearanceWorkspace([]);
    for (const faces of [[wide], [wide, other], [other, wide]]) {
      const tree = buildSurfaceTree(Float64Array.from(faces.flat()));
      for (const radius of [1.25, Infinity]) {
        assert.equal(nearestSurfacePoint(tree, 50, 70, 1, weights, spot, radius, 0.875), 1);
        assert.deepEqual([...spot.slice(0, 3)], [50, 70, 0]);
      }
      spot.fill(7);
      assert.equal(nearestSurfacePoint(tree, 50, 70, 1, weights, spot, 1), Infinity);
      assert.equal(nearestSurfacePoint(tree, 50, 70, 1, weights, spot, Infinity, 1), Infinity);
      assert.ok(spot.every((v) => v === 7));
    }
  });

  test.each([8, 16])("packed projections retain the closest face and reuse two grids for %i queries", (count) => {
    const near = [1, 0, 0, 1, 1, 0, 1, 0, 1];
    const far = [-1, Number.EPSILON, 0, -1, 1, 0, -1, 0, 1];
    const work = createClearanceWorkspace([]);
    const arrays = new Set<bigint[]>();
    const trees = [[far, near], [near, far]].map((faces) => buildSurfaceTree(Float64Array.from(faces.flat())));
    for (let i = 0; i < count; ++i) {
      const distance = nearestSurfacePoint(
        trees[i % 2]!, 0, 0, 0, work.weights, work.spot, Infinity, -Infinity, work.surfaceStack, work,
      );
      assert.equal(distance, 1);
      assert.deepEqual([...work.spot.slice(0, 3)], [1, 0, 0]);
      arrays.add(work.surfaceProjection!.trial);
      arrays.add(work.surfaceProjection!.retained);
    }
    assert.equal(arrays.size, 2);
  });

  test("an interior surface witness does not overflow its common coordinate", (): void => {
    const x = Number.MAX_VALUE;
    const tree = buildSurfaceTree(Float64Array.of(x, 0, 0, x, 1, 0, x, 0, 1));
    assert.equal(tree[1], x);
    assert.ok(tree[4]! >= Math.SQRT1_2 && tree[4]! < 1);
    const { weights, spot } = createClearanceWorkspace([]);
    assert.equal(nearestSurfacePoint(tree, x, 0.05, 0.05, weights, spot), 0);
    assert.deepEqual([...spot.slice(0, 3)], [x, 0.05, 0.05]);
  });

  test("a signed probe at the rounded depth leaves its witness intact", (): void => {
    for (const scale of [1 / 1024, 1, 1024]) {
      const tree = buildSurfaceTree(Float64Array.of(0, 0, 0, -scale, 0, 0, 0, -scale, 0));
      const work = createClearanceWorkspace([]);
      const depth: number = Math.sqrt(3) * scale;
      work.spot.fill(7);
      const probe = (limit: number): number =>
        nearestSurfacePoint(tree, scale, scale, scale, work.weights, work.spot, Infinity, limit);
      assert.equal(probe(depth), Infinity);
      assert.ok(work.spot.every((value) => value === 7));
      assert.equal(probe(scale), depth);
      assert.deepEqual([...work.spot.slice(0, 3)], [0, 0, 0]);
    }
  });

  test("a distant point reads no vertices of an excluded root leaf", (): void => {
    const tree = buildSurfaceTree(Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0));
    let reads: number = 0;
    const counted = new Proxy(tree, {
      get(target, key): unknown {
        if (typeof key === "string" && Number(key) >= SURFACE_TREE_HEADER + 8) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const { weights, spot } = createClearanceWorkspace([]);
    assert.equal(nearestSurfacePoint(counted, 0, 0, 2, weights, spot, 1), Infinity);
    assert.equal(reads, 0);
    assert.equal(nearestSurfacePoint(counted, 0, 0, 2, weights, spot, 3), 2);
    assert.ok(reads > 0);
  });

  test("one transformed leaf serves every opposing branch until the pose changes", (): void => {
    const triangle: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    const b = buildSurfaceTree(Float64Array.from(triangle));
    let reads: number = 0;
    const counted = new Proxy(b, {
      get(target, key): unknown {
        if (typeof key === "string" && Number(key) >= SURFACE_TREE_HEADER + 8) ++reads;
        const value: unknown = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const warm = createClearanceWorkspace([]);
    for (const size of [32, 64, 4, 32]) {
      const a = buildSurfaceTree(Float64Array.from(Array.from({ length: size }, () => triangle).flat()));
      for (const z of [0.25, 8, 0, -0.5]) {
        const poses = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, z, 0, 0, 0, 1);
        const cold = createClearanceWorkspace([]);
        const expected: number = searchSurfaces(a, 0, b, 7, poses, 1, 0, cold);
        const prepared: boolean = warm.surfaceTriangles.has(counted);
        reads = 0;
        assert.equal(searchSurfaces(a, 0, counted, 7, poses, 1, 0, warm), expected);
        if (expected < Infinity) assert.deepEqual(warm.found, cold.found);
        if (prepared) assert.ok(reads <= (z === 8 ? 0 : 9), String(reads));
        // Each pending pair occupies three slots. B never splits here, so
        // only one sibling per level of the median tree can remain pending.
        assert.ok(warm.surfaceStack.length <= 3 * (1 + 4)); // 64 faces, 16 leaves.
        assert.ok(warm.leafBoxes.length <= 7);
      }
    }
  });

  test.each([8, 16])("one mesh packing and one search per selected pair across %i reads", (count) => {
    const mesh = boxShell(1, 1, 1);
    const links = [mesh, mesh].map((solid) => ({ parent: -1, line: null, solids: [solid] }));
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(prepared.success);
    const bodies = prepared.value;
    const tree = bodies.trees[0]![0]!;
    assert.equal(bodies.trees[1]![0], tree);
    const vertices = SURFACE_TREE_HEADER + 8 * tree[0]!;
    let views = 0, nodes = 0, linkReads = 0;
    const observed = new Proxy(tree, {
      get(target, key) {
        if (key === "subarray")
          return (from: number, to?: number) => {
            if (from === vertices && to === undefined) ++views;
            return target.subarray(from, to);
          };
        // Walks read the last word of each visited node to tell leaves
        // from branches. Building a node ball reads only its bounds.
        if (typeof key === "string") {
          const index = Number(key) - SURFACE_TREE_HEADER;
          if (index >= 0 && index < vertices - SURFACE_TREE_HEADER && index % 8 === 7) ++nodes;
        }
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const snapshot = {
      ...bodies, trees: [[observed], [observed]],
      get links() { ++linkReads; return bodies.links; },
    };
    const pair = { type: "apart" as const, a: 0, b: 1, gap: 0.25 };
    const pairs = [pair, { ...pair, b: 9 }, { ...pair, a: 1, b: 0 }];
    const read = AutoMoviePhysicsClearance.prepare({ bodies: snapshot, pairs });
    assert.equal(views, 1);
    const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 3, 0, 0, 0, 0, 0, 1);
    for (const x of [3, 64, 3]) {
      places[7] = x;
      const near = 1.25;
      const index = x === 3 ? 0 : 2;
      views = nodes = linkReads = 0;
      const single = read(places, near, [index]);
      assert.ok(single.success);
      const cost = nodes;
      if (x === 3) assert.ok(cost > 0);
      else assert.equal(cost, 0);
      nodes = 0;
      const order = Array<number>(count).fill(index);
      const repeated = read(places, near, order);
      assert.ok(repeated.success);
      assert.equal(nodes, cost);
      assert.equal(linkReads, 0);
      assert.equal(views, 0);
      const mixed = [index, 1, index, 2 - index];
      const fresh = AutoMoviePhysicsClearancePreparing.prepare({ links });
      assert.ok(fresh.success);
      assert.deepEqual(read(places, near, mixed), AutoMoviePhysicsClearanceReading.read({
        bodies: fresh.value, places, near, pairs: mixed.map((i) => pairs[i]!),
      }));
      assert.equal(views, 0);
      // A one-shot reader never packs a mesh rejected by the link balls.
      nodes = 0;
      for (const result of repeated.value) {
        const cold = AutoMoviePhysicsClearanceReading.read({
          bodies: snapshot, places, near, pairs: [pairs[index]!],
        });
        assert.ok(cold.success);
        assert.deepEqual(result, cold.value[0]);
      }
      assert.equal(views, x === 3 ? count : 0);
      assert.equal(nodes, count * cost);
      // Explicit preparation packs even the distant pair, exactly once
      // per reader. Its later search still costs nothing on rejection.
      views = nodes = 0;
      for (const result of repeated.value) {
        const cold = AutoMoviePhysicsClearance.prepare({ bodies: snapshot, pairs: [pairs[index]!] })(places, near);
        assert.ok(cold.success);
        assert.deepEqual(result, cold.value[0]);
      }
      assert.equal(views, count);
      assert.equal(nodes, count * cost);
    }
  });

  test("selects only due pairs from a prepared snapshot in request order", (): void => {
    const mesh = boxShell(1, 1, 1);
    const { value: bodies } = AutoMoviePhysicsClearancePreparing.prepare({
      links: [mesh, mesh, { ...mesh, closed: false }].map((solid) => ({
        parent: -1, line: null, solids: [solid],
      })),
    });
    const pair = { type: "apart" as const, a: 0, b: 1, gap: 0.25 };
    const pairs = [pair, { ...pair, b: 5 }, { ...pair, a: 1, b: 0 },
      { ...pair, type: "inside" as const, b: 2 }];
    let reads: number = 0;
    const read = AutoMoviePhysicsClearance.prepare({
      bodies: { ...bodies, get trees() { ++reads; return bodies.trees; } }, pairs,
    });
    const prepared: number = reads;
    for (const x of [3, 1.5, 3]) {
      const places = Float64Array.of(
        0, 0, 0, 0, 0, 0, 1, x, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1,
      );
      for (const order of [[2], [3, 0, 1, 0], [], [0, 2], [2, 2]]) {
        const expected = AutoMoviePhysicsClearanceReading.read({
          bodies, pairs: order.map((i) => pairs[i]!), places, near: 0,
        });
        assert.deepEqual(read(places, 0, order), expected);
      }
      const invalid = read(places, 0, [0, 4, 2]);
      assert.equal(invalid.success, false);
      assert.deepEqual(invalid.errors.map(({ segments }) => segments), [["pairs", 1]]);
      assert.equal(invalid.value[1], null);
      assert.deepEqual([invalid.value[0], invalid.value[2]], read(places, 0, [0, 2]).value);
      assert.equal(reads, prepared);
    }
  });

  test("a fast step can keep a certified frontier but cannot build a replacement", (): void => {
    const corners: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);
    const tree: Float64Array = buildSurfaceTree(corners);
    const first = collectSurfaceFrontier(tree, corners, 1, 1);
    assert.ok(first);
    const moved: Float64Array = corners.map((v, i) => i % 3 === 2 ? 1.25 : v);
    assert.equal(collectSurfaceFrontier(tree, moved, 0.5, 1, first, false), first);
    assert.ok(first.travel >= 1.25);
    assert.equal(collectSurfaceFrontier(tree, moved, 1, 1, first, false), undefined);
    assert.equal(collectSurfaceFrontier(tree.slice(), corners, 1, 1, first, false), undefined);
  });

  test("the obstacle plane rejects a sloping face across overlapping facet projections", (): void => {
    const poses: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    for (const scale of [0.001, 1, 100]) {
      const tree: Float64Array = buildSurfaceTree(
        Float64Array.of(0, 0, 1, 3, 0, -0.25, 0, 3, -0.25).map((v) => v * scale),
      );
      const work = createClearanceWorkspace([]);
      const flat: Float64Array = Float64Array.of(0, 0, 0, 2, 0, 0, 0, 2, 0).map((v) => v * scale);
      const core = packTriangle(flat, 0);
      assert.equal(searchSurface(core, 0, tree, 7, poses, scale / 10, 0, work), Infinity);
      assert.equal(work.surfaceTriangles.get(tree)?.filledCount ?? 0, 0);
      const wider = packTriangle(flat.map((v) => v * 1.5), 0);
      const cut: number = searchSurface(wider, 0, tree, 7, poses, scale / 10, 0, work);
      assert.ok(cut <= scale * 1e-12);
      assert.equal(work.surfaceTriangles.get(tree)?.filledCount, 1);
    }
  });

  test("a prior triangle bounds a moving facet without selecting the winner or breaking ties", (): void => {
    const wall: number[] = [];
    for (const z of [-0.5, -0.25, 0, 0]) wall.push(-1, -1, z, 1, -1, z, 0, 1, z);
    const tree: Float64Array = buildSurfaceTree(Float64Array.from(wall));
    const poses: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const witness = { tree, triangle: -1, weights: new Float64Array(6) };
    for (const z of [0.125, 0.0625, -0.125, -0.49, 0, 0.125]) {
      const core = packTriangle(Float64Array.of(-0.1, 0, z, 0.1, 0, z, 0, 0.1, z), 0);
      const cold = createClearanceWorkspace([]);
      const warm = createClearanceWorkspace([]);
      const expected: number = searchSurface(core, 0, tree, 7, poses, 1, 0, cold);
      const actual: number = searchSurface(core, 0, tree, 7, poses, 1, 0, warm, undefined, witness);
      assert.ok(Object.is(actual, expected));
      assert.deepEqual(warm.found, cold.found);
      if (z === 0.0625) {
        assert.equal(cold.surfaceTriangles.get(tree)?.filledCount, 4);
        assert.equal(warm.surfaceTriangles.get(tree)?.filledCount, 2);
      }
    }
  });

  test("prepared poses own the pairs and take the solids once across failures and reordered reads", (): void => {
    for (const scale of [1, 100]) {
      const mesh = boxShell(scale, scale, scale);
      const { value: bodies } = AutoMoviePhysicsClearancePreparing.prepare({
        links: [mesh, mesh].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
      });
      let reads: number = 0;
      const pair = { type: "apart" as const, a: 0, b: 1, gap: scale / 4 };
      const pairs = [pair, { ...pair, b: 3 }];
      const poses = [5, 2.5, 1.5].map((x) =>
        Float64Array.of(0, 0, 0, 0, 0, 0, 1, x * scale, 0, 0, 0, 0, 0, 1));
      poses.push(poses[0]!.slice(0, 7));
      const expected = poses.map((places) => AutoMoviePhysicsClearanceReading.read({ bodies, pairs, places, near: scale }));
      const read = AutoMoviePhysicsClearance.prepare({
        bodies: { ...bodies, get trees() { ++reads; return bodies.trees; } }, pairs,
      });
      const prepared: number = reads;
      pair.b = 0;
      for (const i of [1, 3, 2, 0, 1])
        assert.deepEqual(read(poses[i]!, scale), expected[i]);
      assert.equal(reads, prepared);
    }
  });

  test("stationary planes exclude a triangle inside the box only while its gap is proved", (): void => {
    const tree = buildSurfaceTree(Float64Array.of(0.9, 0.9, 0, 1, 0.9, 0, 0.9, 1, 0));
    const corners = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);
    const first = collectSurfaceFrontier(tree, corners, 0.05, 0.1);
    assert.ok(first);
    assert.equal(first.root, null);
    const moved = corners.map((v, i) => i % 3 === 2 ? 0.01 : v + 0.4);
    const next = collectSurfaceFrontier(tree, moved, 0.05, 0.1, first);
    assert.ok(next);
    assert.notEqual(next.root, null);
    const poses = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const work = createClearanceWorkspace([]);
    const core = packTriangle(corners, 0);
    assert.equal(searchSurface(core, 0, tree, 7, poses, 0.05, 0, work), Infinity);
    assert.equal(work.surfaceTriangles.size, 0);
    const translated = poses.slice();
    translated[0] = 0.4;
    translated[1] = 0.4;
    translated[2] = 0.01;
    const direct = searchSurface(core, 0, tree, 7, translated, 0.05, 0, work);
    assert.ok(Math.abs(direct - 0.01) < 1e-12);
    const gap = searchSurface(packTriangle(moved, 0), 0, tree, 7, poses, 0.05, 0,
      createClearanceWorkspace([]), next);
    assert.ok(Math.abs(gap - 0.01) < 1e-12);
  });

  test("a stationary facet keeps the original forks until cumulative travel consumes its margin", (): void => {
    const wall: number[] = [];
    for (let x: number = -32; x <= 32; ++x)
      wall.push(x - 0.5, -1, 0, x + 0.5, -1, 0, x, 1, 0);
    const tree: Float64Array = buildSurfaceTree(Float64Array.from(wall));
    const poses: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const corners: Float64Array = Float64Array.of(-0.5, -0.1, 0.1, 0.5, -0.1, 0.1, 0, 0.1, 0.1);
    const first = collectSurfaceFrontier(tree, corners, 0.25, 0.25);
    assert.ok(first);
    assert.ok(first.branches.length < tree[0]! / 2);
    const work = createClearanceWorkspace([]);
    for (const offset of [0, 0.125, -0.2, 0.24, 0.25, 0.375, 3]) {
      const moved: Float64Array = corners.map((v, i) => i % 3 === 0 ? v + offset : v);
      const kept = collectSurfaceFrontier(tree, moved, 0.25, 0.25, first);
      assert.ok(kept);
      assert.equal(kept === first, Math.abs(offset) < 0.25);
      const core = packTriangle(moved, 0);
      const cold = createClearanceWorkspace([]);
      const reference: number = searchSurface(core, 0, tree, 7, poses, 0.25, 0, cold);
      const result: number = searchSurface(core, 0, tree, 7, poses, 0.25, 0, work, kept);
      assert.ok(Object.is(result, reference));
      assert.deepEqual(work.found, cold.found);
    }
    assert.notEqual(collectSurfaceFrontier(tree, corners, 0.51, 0.25, first), first);
    assert.notEqual(collectSurfaceFrontier(tree.slice(), corners, 0.25, 0.25, first), first);
  });

  test("searchSurfaces matches rotated mesh separation and rejects roots beyond within", (): void => {
    const triA = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);
    const triB = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);
    const treeA = buildSurfaceTree(triA);
    const treeB = buildSurfaceTree(triB);
    const work = createClearanceWorkspace([]);

    // Rotate A by +90 deg about Z (maps +X to +Y, +Y to -X) at (0, 0, 0); place B at (0, 0, 0.5).
    const places = Float64Array.of(0, 0, 0, QUARTER_Z.x, QUARTER_Z.y, QUARTER_Z.z, QUARTER_Z.w, 0, 0, 0.5, 0, 0, 0, 1);
    const hit = searchSurfaces(treeA, 0, treeB, 7, places, 2, -Infinity, work);
    assert.ok(Math.abs(hit - 0.5) < 1e-12, `expected 0.5, got ${hit}`);

    // Root reject when within is smaller than root-sphere separation.
    const farPlaces = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 10, 0, 0, 0, 0, 0, 1);
    const rejected = searchSurfaces(treeA, 0, treeB, 7, farPlaces, 0.5, -Infinity, work);
    assert.equal(rejected, Infinity);
  });

  test("the ball around a node is worked out at its first visit, and none for two roots that lie apart", (): void => {
    const wall: number[] = [];
    for (let x: number = -16; x <= 16; ++x) wall.push(x - 0.5, -1, 0, x + 0.5, -1, 0, x, 1, 0);
    const [a, b] = [Float64Array.from(wall), Float64Array.from(wall, (one, at) => (at % 3 === 0 ? 0.7 * one : one))].map(buildSurfaceTree);
    let boxes: number = 0;
    const counted: Float64Array = new Proxy(a!, { get: (tree, key) => {
      const at: number = Number(key) - 6;
      if (at >= 0 && at < 8 * tree[0]! && at % 8 < 6) ++boxes;
      const value: unknown = Reflect.get(tree, key, tree);
      return typeof value === "function" ? value.bind(tree) : value;
    } });
    const poses: readonly Float64Array[] = [[0, 0.3], [3, 0.1], [-8, 0.5], [0, 0.3]].map(([x, z]) =>
      Float64Array.of(0, 0, 0, 0, 0, 0, 1, x!, 0, z!, QUARTER_Z.x, QUARTER_Z.y, QUARTER_Z.z, QUARTER_Z.w));
    const warm = createClearanceWorkspace([]);
    assert.equal(searchSurfaces(counted, 0, b!, 7, Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 90, 0, 0, 0, 1), 1, 0, warm), Infinity);
    assert.deepEqual([boxes, warm.surfaceBalls.size], [0, 0]);
    for (const [index, places] of poses.entries()) {
      const cold = createClearanceWorkspace([]);
      boxes = 0;
      const kept: number = searchSurfaces(counted, 0, b!, 7, places, 5, 0, warm);
      const seen: number = boxes;
      assert.ok(Object.is(kept, searchSurfaces(a!, 0, b!, 7, places, 5, 0, cold)));
      assert.deepEqual(warm.found, cold.found);
      if (index === 0) assert.ok(seen > 0);
      if (index === 3) assert.equal(seen, 0);
    }
  });

  test("readClearances prunes with gap + near and matches prepareClearanceReader across poses", (): void => {
    // Two long thin shells whose bounding balls overlap even when true separation is 0.4 m.
    const longBox: IAutoMovieRigSolid = boxShell(2, 0.05, 0.05);
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [longBox] },
        { parent: -1, line: null, solids: [longBox] },
      ],
    });
    assert.ok(prepared.success);
    const reader = prepareClearanceReader(prepared.value);
    const pair = { type: "apart" as const, a: 0, b: 1, gap: 0.05 };

    // True distance along Y is 0.5 - 0.1 = 0.4 m, while bounding balls overlap (radius ~2 m).
    const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0.5, 0, 0, 0, 0, 1);
    // Pruned with near = 0.2 -> gap + near = 0.25 < 0.4 -> returns conservative lower bound >= 0.25, exact = false.
    const pruned = AutoMoviePhysicsClearanceReading.read({
      bodies: prepared.value,
      pairs: [pair],
      places,
      near: 0.2,
    });
    assert.ok(pruned.success);
    assert.equal(pruned.value[0]!.exact, false);
    assert.ok(pruned.value[0]!.distance >= 0.25 && pruned.value[0]!.distance <= 0.4 + 1e-9);

    const preparedPruned = reader.readPair("apart", 0, 1, 0.05, places, 0.2);
    assert.deepEqual(preparedPruned, pruned.value[0]);

    // Unpruned with near = 0.5 -> gap + near = 0.55 > 0.4 -> exact distance 0.4.
    const exact = AutoMoviePhysicsClearanceReading.read({
      bodies: prepared.value,
      pairs: [pair],
      places,
      near: 0.5,
    });
    assert.ok(exact.success);
    assert.equal(exact.value[0]!.exact, true);
    assert.ok(Math.abs(exact.value[0]!.distance - 0.4) < 1e-9);
    assert.deepEqual(reader.readPair("apart", 0, 1, 0.05, places, 0.5), exact.value[0]);
  });

  test("two mesh faces sharing both endpoints select the nearer projection in either order", () => {
    const sheet = (...heights: number[]): IAutoMovieRigSolidMesh => ({
      ...boxShell(1, 1, 1), closed: false,
      positions: Float64Array.from(heights.flatMap((y) => [-1, y, -1, 1, y, -1, 0, y, 1])),
      indices: Uint32Array.from({ length: 3 * heights.length }, (_, i) => i),
    });
    const step = 2 ** -55;
    const pairs = [{ type: "apart", a: 0, b: 1, gap: 0 }, { type: "apart", a: 1, b: 0, gap: 0 }] as const;
    const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1);
    for (const heights of [[-step, -2 * step], [-2 * step, -step]]) {
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({
        links: [sheet(0), sheet(...heights)].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
      });
      assert.ok(prepared.success);
      const props = { bodies: prepared.value, pairs };
      const read = AutoMoviePhysicsClearance.prepare(props);
      // Both gaps round up to 1. The strict cutoff must admit both,
      // and only the residual distinguishes the nearer sheet.
      const reference = AutoMoviePhysicsClearanceReading.read({ ...props, places });
      assert.ok(reference.success);
      assert.deepEqual(read(places, 1), reference);
      for (const [i, hit] of reference.value.entries()) {
        assert.ok(hit.exact);
        assert.deepEqual([hit.near, hit.distance, hit.far], [1 - 4 * step, 1, 1]);
        assert.deepEqual(hit.residual, { near: -2 * step, far: -2 * step });
        assert.equal(hit.normal.y, i === 0 ? 1 : -1);
      }
    }
  });

  test("readClearances and prepareClearanceReader never leak prior-pair ball witnesses across inside/concentric pruned pairs", (): void => {
    const ballSmall: IAutoMovieRigSolid = {
      kind: "sphere",
      id: "small",
      material: "stone",
      radius: 0.1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
    };
    const ballBig: IAutoMovieRigSolid = {
      kind: "sphere",
      id: "big",
      material: "stone",
      radius: 2,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
    };
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [ballSmall] },
        { parent: -1, line: null, solids: [ballSmall] },
        { parent: -1, line: null, solids: [ballBig] },
      ],
    });
    assert.ok(prepared.success);
    // Pair 0 (0 vs 1): far apart at x = 0 and x = 10 -> populates ball scratch with x witnesses.
    // Pair 1 (0 inside 2): concentric at x = 0 with margin 1.9 m > near = 0.5 -> pruned (!far && !hit), must NOT leak x = 10 witnesses!
    const places = Float64Array.of(
      0, 0, 0, 0, 0, 0, 1,
      10, 0, 0, 0, 0, 0, 1,
      0, 0, 0, 0, 0, 0, 1,
    );
    const pairs = [
      { type: "apart" as const, a: 0, b: 1, gap: 0 },
      { type: "inside" as const, a: 0, b: 2, gap: 0 },
    ];
    const direct = AutoMoviePhysicsClearanceReading.read({
      bodies: prepared.value,
      pairs,
      places,
      near: 0.5,
    });
    assert.ok(direct.success);
    assert.equal(direct.value[1]!.exact, false);
    assert.deepEqual(direct.value[1]!.pointA, { x: 0, y: 0, z: 0 });
    assert.deepEqual(direct.value[1]!.pointB, { x: 0, y: 0, z: 0 });
    assert.deepEqual(direct.value[1]!.normal, { x: 0, y: 1, z: 0 });

    const reader = prepareClearanceReader(prepared.value);
    const batched = reader.readBatch(pairs, places, 0.5);
    assert.deepEqual(batched[1], direct.value[1]);
  });

  test("Rank #5: searchSurface caches static obstacle triangles per request, rebuilds on new surface, and preserves exact witnesses", (): void => {
    // 4-triangle static obstacle mesh (2 symmetric quads at z = 0).
    const obstacleCorners = Float64Array.of(
      -1, -1, 0, 0, -1, 0, 0, 1, 0,
      -1, -1, 0, 0, 1, 0, -1, 1, 0,
      0, -1, 0, 1, -1, 0, 1, 1, 0,
      0, -1, 0, 1, 1, 0, 0, 1, 0,
    );
    const tree1 = buildSurfaceTree(obstacleCorners);
    const queryCorners = Float64Array.of(-0.1, -0.1, 0, 0.1, -0.1, 0, 0, 0.1, 0);
    const queryCore = packTriangle(queryCorners, 0);
    const work = createClearanceWorkspace([]);

    // Repeated visits across 5 poses (including equidistant tie at x = 0 and overlapping containment at z = 0).
    const testPoses: readonly Float64Array[] = [
      Float64Array.of(0, 0, 0.25, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
      Float64Array.of(-0.5, 0, 0.1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
      Float64Array.of(0.5, 0, 0.1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
      Float64Array.of(0, 0, 0.0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
      Float64Array.of(0, 0, 0.25, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
    ];
    for (const places of testPoses) {
      const distCached = searchSurface(queryCore, 0, tree1, 7, places, 2, -Infinity, work);
      const coldWork = createClearanceWorkspace([]);
      const distCold = searchSurface(queryCore, 0, tree1, 7, places, 2, -Infinity, coldWork);
      assert.equal(Object.is(distCached, distCold), true);
      assert.equal(Object.is(work.found.distance, coldWork.found.distance), true);
      assert.deepEqual(work.found.pointA, coldWork.found.pointA);
      assert.deepEqual(work.found.pointB, coldWork.found.pointB);
      assert.deepEqual(work.found.normal, coldWork.found.normal);
    }
    const { entries, filledCount: reached1 } = work.surfaceTriangles.get(tree1)!;
    assert.ok(reached1 >= 1 && reached1 <= 4);
    assert.equal(entries.filter((one) => one !== undefined).length, reached1, "each triangle is filled once");

    // The whole sequence again fills no triangle.
    const kept = [...entries];
    for (const places of testPoses)
      searchSurface(queryCore, 0, tree1, 7, places, 2, -Infinity, work);
    assert.equal(work.surfaceTriangles.get(tree1)!.filledCount, reached1);
    assert.ok(kept.every((one, at) => one === entries[at]));

    // Changed surface (new tree) must rebuild its triangles cleanly.
    const shiftedCorners = obstacleCorners.map((v, idx) => (idx % 3 === 2 ? v - 0.1 : v));
    const tree2 = buildSurfaceTree(shiftedCorners);
    const dist2 = searchSurface(queryCore, 0, tree2, 7, testPoses[0]!, 2, -Infinity, work);
    assert.ok(Math.abs(dist2 - 0.35) < 1e-12);
    assert.ok(work.surfaceTriangles.get(tree2)!.filledCount >= 1);
    assert.equal(work.surfaceTriangles.get(tree1)!.filledCount, reached1);
  });

  test("searchSurface rejects leaf triangles beyond bestLimit via AABB and separating planes before filling cores", (): void => {
    // 4-triangle leaf: triangle 0 lies at z = 0 (distance 0.05 to query), triangles 1..3 lie behind at z = -0.2 (distance 0.25).
    const obstacleCorners = Float64Array.of(
      -0.2, -0.2, 0, 0.2, -0.2, 0, 0, 0.2, 0,
      -0.2, -0.2, -0.2, 0.2, -0.2, -0.2, 0, 0.2, -0.2,
      -0.2, -0.2, -0.25, 0.2, -0.2, -0.25, 0, 0.2, -0.25,
      -0.2, -0.2, -0.3, 0.2, -0.2, -0.3, 0, 0.2, -0.3,
    );
    const tree = buildSurfaceTree(obstacleCorners);
    const queryCorners = Float64Array.of(-0.05, -0.05, 0.05, 0.05, -0.05, 0.05, 0, 0.05, 0.05);
    const queryCore = packTriangle(queryCorners, 0);
    const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const work = createClearanceWorkspace([]);
    const dist = searchSurface(queryCore, 0, tree, 7, places, 0.5, -Infinity, work);
    assert.ok(Math.abs(dist - 0.05) < 1e-12, `expected exact distance 0.05, got ${dist}`);
    assert.equal(work.surfaceTriangles.get(tree)?.filledCount, 1, "triangles behind z = 0 are rejected before they are filled");
  });

  test("searchSurfaces rejects distant leaf triangle pairs via relative AABB before filling cores (C4)", (): void => {
    // Leaf A has 4 triangles (tri 0 at z = 0; tris 1..3 far behind at z = -0.3..-0.4).
    // Leaf B has 4 triangles (tri 0 at z = 0.05; tris 1..3 far behind at z = 0.35..0.45).
    const cornersA = Float64Array.of(
      -0.2, -0.2, 0, 0.2, -0.2, 0, 0, 0.2, 0,
      -0.2, -0.2, -0.3, 0.2, -0.2, -0.3, 0, 0.2, -0.3,
      -0.2, -0.2, -0.35, 0.2, -0.2, -0.35, 0, 0.2, -0.35,
      -0.2, -0.2, -0.4, 0.2, -0.2, -0.4, 0, 0.2, -0.4,
    );
    const cornersB = Float64Array.of(
      -0.2, -0.2, 0.05, 0.2, -0.2, 0.05, 0, 0.2, 0.05,
      -0.2, -0.2, 0.35, 0.2, -0.2, 0.35, 0, 0.2, 0.35,
      -0.2, -0.2, 0.4, 0.2, -0.2, 0.4, 0, 0.2, 0.4,
      -0.2, -0.2, 0.45, 0.2, -0.2, 0.45, 0, 0.2, 0.45,
    );
    const treeA = buildSurfaceTree(cornersA);
    const treeB = buildSurfaceTree(cornersB);
    const places = Float64Array.of(
      0, 0, 0, QUARTER_Z.x, QUARTER_Z.y, QUARTER_Z.z, QUARTER_Z.w,
      0, 0, 0, 0, 0, 0, 1,
    );
    const work = createClearanceWorkspace([]);
    const dist = searchSurfaces(treeA, 0, treeB, 7, places, 0.5, -Infinity, work);
    assert.ok(Math.abs(dist - 0.05) < 1e-12, `expected 0.05, got ${dist}`);
    // Once pair (0, 0) sets least = 0.05, all 3 distant triangles in A and B are rejected by certified AABB bounds.
    assert.equal(work.surfaceTriangles.get(treeA)?.filledCount, 1);
    assert.equal(work.surfaceTriangles.get(treeB)?.filledCount, 1);

    // Positive control: when all 4 triangles in B sit within 0.05 of A (at z = 0.05..0.06), all must be checked.
    const closeB = buildSurfaceTree(
      Float64Array.of(
        -0.2, -0.2, 0.06, 0.2, -0.2, 0.06, 0, 0.2, 0.06,
        -0.2, -0.2, 0.058, 0.2, -0.2, 0.058, 0, 0.2, 0.058,
        -0.2, -0.2, 0.055, 0.2, -0.2, 0.055, 0, 0.2, 0.055,
        -0.2, -0.2, 0.05, 0.2, -0.2, 0.05, 0, 0.2, 0.05,
      ),
    );
    const closeWork = createClearanceWorkspace([]);
    const closeDist = searchSurfaces(treeA, 0, closeB, 7, places, 0.5, -Infinity, closeWork);
    assert.ok(Math.abs(closeDist - 0.05) < 1e-12);
    assert.equal(closeWork.surfaceTriangles.get(closeB)?.filledCount, 4);
  });

  test("iterative BVH traversals handle a depth-20000 surface tree without stack overflow", (): void => {
    // Build a valid left-skewed BVH of depth 20,000 whose leaf at node D holds a single target triangle
    // (0, 1, 0), (1, 1, 0), (0, 1, 1) (horizontal at y = 1) and whose right siblings sit far away at x = 1000.
    const depth: number = 20_000;
    const nodeCount: number = 2 * depth + 1;
    const tree: Float64Array = new Float64Array(SURFACE_TREE_HEADER + 8 * nodeCount + 18);
    tree[0] = nodeCount;
    tree[1] = 500;
    tree[2] = 500;
    tree[3] = 500;
    tree[4] = 1000;
    tree[5] = 0;
    for (let i: number = 0; i < depth; ++i) {
      const at: number = SURFACE_TREE_HEADER + 8 * i;
      tree[at] = -1;
      tree[at + 1] = -1;
      tree[at + 2] = -1;
      tree[at + 3] = 1001;
      tree[at + 4] = 1001;
      tree[at + 5] = 1001;
      tree[at + 6] = depth + 1 + i;
      tree[at + 7] = 0;
    }
    // Target leaf at node index `depth`: triangle 0 in [0,1] x {1} x [0,1].
    const leafAt: number = SURFACE_TREE_HEADER + 8 * depth;
    tree[leafAt] = 0;
    tree[leafAt + 1] = 1;
    tree[leafAt + 2] = 0;
    tree[leafAt + 3] = 1;
    tree[leafAt + 4] = 1;
    tree[leafAt + 5] = 1;
    tree[leafAt + 6] = 0;
    tree[leafAt + 7] = 1;
    // Far right sibling leaves: triangle 1 at (1000, 1000, 1000).
    for (let i: number = 0; i < depth; ++i) {
      const farAt: number = SURFACE_TREE_HEADER + 8 * (depth + 1 + i);
      tree[farAt] = 1000;
      tree[farAt + 1] = 1000;
      tree[farAt + 2] = 1000;
      tree[farAt + 3] = 1001;
      tree[farAt + 4] = 1001;
      tree[farAt + 5] = 1001;
      tree[farAt + 6] = 1;
      tree[farAt + 7] = 1;
    }
    const cornersAt: number = SURFACE_TREE_HEADER + 8 * nodeCount;
    // Triangle 0: (0, 1, 0), (1, 1, 0), (0, 1, 1)
    tree.set([0, 1, 0, 1, 1, 0, 0, 1, 1], cornersAt);
    // Triangle 1: far away
    tree.set([1000, 1000, 1000, 1001, 1000, 1000, 1000, 1000, 1001], cornersAt + 9);

    assert.equal(belowSurface(tree, 0.25, 0.5, 0.25), true);
    assert.equal(insideSurface(tree, 0.25, 0.5, 0.25), false);
    const weights: Float64Array = new Float64Array(3);
    const out: Float64Array = new Float64Array(6);
    const nearest: number = nearestSurfacePoint(tree, 0.25, 0.5, 0.25, weights, out, 2);
    assert.ok(Math.abs(nearest - 0.5) < 1e-12, `expected nearest 0.5, got ${nearest}`);
    const visited: number[] = [];
    visitSurfaceCorners(tree, Float64Array.of(0.25, 1, 0.25), 2, (at) => visited.push(at));
    assert.deepEqual(visited, [0, 3, 6]);
    const queryCorners: Float64Array = Float64Array.of(0.2, 0.5, 0.2, 0.3, 0.5, 0.2, 0.2, 0.5, 0.3);
    const frontier = collectSurfaceFrontier(tree, queryCorners, 1, 0.25);
    assert.ok(frontier && frontier.root !== null);
    const poses: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const queryCore = packTriangle(queryCorners, 0);
    const work = createClearanceWorkspace([]);
    const distDirect: number = searchSurface(queryCore, 0, tree, 7, poses, 2, -Infinity, work);
    assert.ok(Math.abs(distDirect - 0.5) < 1e-12, `expected searchSurface 0.5, got ${distDirect}`);
    const distFrontier: number = searchSurface(queryCore, 0, tree, 7, poses, 2, -Infinity, work, frontier);
    assert.ok(Math.abs(distFrontier - 0.5) < 1e-12, `expected frontier searchSurface 0.5, got ${distFrontier}`);
    const smallTree: Float64Array = buildSurfaceTree(queryCorners);
    const distPair: number = searchSurfaces(tree, 0, smallTree, 7, poses, 2, -Infinity, work);
    assert.ok(Math.abs(distPair - 0.5) < 1e-12, `expected searchSurfaces 0.5, got ${distPair}`);
  });

  test("reuses movePoses and frontier scratch without subarray or single-axis sqrt overhead at N=8 and 16", (): void => {
    const OrigF64 = globalThis.Float64Array;
    const origSub = Float64Array.prototype.subarray;
    const origSqrt = Math.sqrt;

    // 1. Steady-state readSurfaceDistance moveOut allocates 0 Float64Arrays and 0 subarrays with bit-exact parity.
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [boxShell(0.5, 0.5, 0.5)] }],
    });
    assert.ok(prepared.success);
    const boxSurface = gatherClearanceSolids(prepared.value, 0, 1e-4)[0] as IClearanceSurface;
    const cutTri: IClearanceConvex = {
      type: "convex",
      solid: {
        kind: "sphere", id: "cut", material: "stone", radius: 0,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
      },
      spread: 0,
      corners: packTriangle(Float64Array.of(0.474, 0, 0.52, 0.574, 0, 0.42, 0.56, 0.06, 0.54), 0),
    };
    const poses = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const warmWork = createClearanceWorkspace([boxSurface]);
    // Warm up lazy movePoses once, then assert 0 Float64Array/subarray allocs over N=8,16 calls.
    assert.equal(readSurfaceDistance("apart", cutTri, 0, boxSurface, 7, poses, 0.05, warmWork, warmWork.trial), true);
    for (const count of [8, 16]) {
      let f64Allocs: number = 0;
      let subAllocs: number = 0;
      try {
        (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigF64, {
          construct(target, args, newTarget) {
            ++f64Allocs;
            return Reflect.construct(target, args, newTarget);
          },
        });
        Float64Array.prototype.subarray = function (...args: Parameters<Float64Array["subarray"]>) {
          ++subAllocs;
          return origSub.apply(this, args);
        };
        for (let i: number = 0; i < count; ++i) {
          assert.equal(readSurfaceDistance("apart", cutTri, 0, boxSurface, 7, poses, 0.05, warmWork, warmWork.trial), true);
        }
      } finally {
        (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigF64;
        Float64Array.prototype.subarray = origSub;
      }
      assert.equal(f64Allocs, 0, `N=${count}: warm moveOut must allocate 0 Float64Arrays`);
      assert.equal(subAllocs, 0, `N=${count}: warm moveOut must allocate 0 subarrays`);
      const coldWork = createClearanceWorkspace([boxSurface]);
      readSurfaceDistance("apart", cutTri, 0, boxSurface, 7, poses, 0.05, coldWork, coldWork.trial);
      assert.equal(Object.is(warmWork.trial.near, coldWork.trial.near), true);
      assert.equal(Object.is(warmWork.trial.far, coldWork.trial.far), true);
      assert.deepEqual(warmWork.trial.pointA, coldWork.trial.pointA);
      assert.deepEqual(warmWork.trial.pointB, coldWork.trial.pointB);
      assert.deepEqual(warmWork.trial.normal, coldWork.trial.normal);
    }

    // 2. Obstacle-plane rejection via offset writeFacetAxes allocates 0 subarrays,
    //    single-axis separated leaf pruning in searchSurfaces skips Math.sqrt, and
    //    collectSurfaceFrontier allocates only reference + lower Float64Arrays (<= 2, down from 4).
    const slopingTree = buildSurfaceTree(Float64Array.of(0, 0, 1, 3, 0, -0.25, 0, 3, -0.25));
    const flatCore = packTriangle(Float64Array.of(0, 0, 0, 2, 0, 0, 0, 2, 0), 0);
    const slabCoords: number[] = [];
    for (let i: number = 0; i < 4; ++i) {
      const z: number = -0.3 * i;
      slabCoords.push(-0.2, -0.2, z, 0.2, -0.2, z, 0, 0.2, z);
    }
    const slabA = buildSurfaceTree(Float64Array.from(slabCoords));
    const slabB = buildSurfaceTree(Float64Array.from(slabCoords, (v, idx) => (idx % 3 === 2 ? -v + 0.05 : v)));
    const qCore = packTriangle(Float64Array.of(-0.05, -0.05, 0.05, 0.05, -0.05, 0.05, 0, 0.05, 0.05), 0);
    const work = createClearanceWorkspace([]);
    let subCalls: number = 0;
    let sqrtCalls: number = 0;
    let frontierF64: number = 0;
    try {
      Float64Array.prototype.subarray = function (...args: Parameters<Float64Array["subarray"]>) {
        ++subCalls;
        return origSub.apply(this, args);
      };
      // Sloping triangle overlaps AABB so searchSurface builds obstacle axes via writeFacetAxes(tree, obstacle, base).
      assert.equal(searchSurface(flatCore, 0, slopingTree, 7, poses, 0.1, 0, work), Infinity);
      assert.equal(work.surfaceAxes.get(slopingTree)?.[0]?.length, 20);
      assert.equal(subCalls, 0, "writeFacetAxes offset path must allocate 0 subarrays");

      Math.sqrt = (v: number): number => {
        ++sqrtCalls;
        return origSqrt(v);
      };
      // Stop at the first nearest triangle to measure the common root
      // and witness work. The remaining 15 pairs are separated on Z.
      const early: number = searchSurfaces(slabA, 0, slabB, 7, poses, 0.5, 0.1, work);
      assert.ok(Math.abs(early - 0.05) < 1e-12);
      sqrtCalls = 0;
      const repeated: number = searchSurfaces(slabA, 0, slabB, 7, poses, 0.5, 0.1, work);
      const firstPairRoots: number = sqrtCalls;
      sqrtCalls = 0;
      const dist2: number = searchSurfaces(slabA, 0, slabB, 7, poses, 0.5, -Infinity, work);
      assert.ok(Math.abs(dist2 - 0.05) < 1e-12);
      assert.equal(dist2, repeated);
      assert.equal(sqrtCalls, firstPairRoots, "separated leaf pairs need no further square roots");
      Math.sqrt = origSqrt;

      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigF64, {
        construct(target, args, newTarget) {
          ++frontierF64;
          return Reflect.construct(target, args, newTarget);
        },
      });
      const fr = collectSurfaceFrontier(slabA, qCore.vertices, 0.5, 0.2, undefined, true, work);
      assert.ok(fr !== undefined);
      assert.ok(frontierF64 <= 2, `collectSurfaceFrontier must reuse bounds/axes scratch, got ${frontierF64} Float64Arrays`);
    } finally {
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigF64;
      Float64Array.prototype.subarray = origSub;
      Math.sqrt = origSqrt;
    }
  });
});
