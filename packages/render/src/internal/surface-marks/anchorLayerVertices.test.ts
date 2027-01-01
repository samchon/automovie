import assert from "node:assert/strict";
import * as THREE from "three";
import { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";
import { test } from "vitest";

import type { ILinkSurfaceTriangle } from "./ILinkSurfaceTriangle";
import { anchorLayerVertices } from "./anchorLayerVertices";

test("limits bound and corner reads for points one millimetre off a strip", (): void => {
  const mesh: THREE.Mesh = new THREE.Mesh();
  const toMesh: THREE.Matrix4 = new THREE.Matrix4();
  const counts: number[] = [];
  const limits: number[] = [];
  for (const count of [128, 256]) {
    const positions: number[] = [];
    const indices: number[] = [];
    const triangles: ILinkSurfaceTriangle[] = [];
    const targets: Float64Array = new Float64Array(count * 3);
    for (let i: number = 0; i < count; ++i) {
      const x: number = (count - 1 - i) * 2;
      positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0);
      const corners: [number, number, number] = [3 * i, 3 * i + 1, 3 * i + 2];
      indices.push(...corners);
      triangles.push({ mesh, corners, toMesh });
      targets.set([x + 0.25, 0.25, 0.001], 3 * i);
    }
    let reads: number = 0;
    function counted(values: Float64Array): Float64Array {
      return new Proxy(values, {
        get(table, key): unknown {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(table, key, table);
        },
      });
    }
    const tree = AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy(positions, indices);
    const hits = anchorLayerVertices(
      { ...tree, box: counted(tree.box), corner: counted(tree.corner) }, triangles, targets,
    );
    assert.equal(hits.length, count);
    for (let i: number = 0; i < count; ++i) {
      assert.equal(hits[i]!.triangle, triangles[i]);
      assert.deepEqual(hits[i]!.shares, [0.5, 0.25, 0.25]);
    }
    counts.push(reads);
    // Two boxes per level, with the final two levels replaced by four triangle tests.
    limits.push(count * (12 * Math.log2(count) + 4 * 18));
  }
  assert.ok(counts.every((n, i) => n <= limits[i]!), JSON.stringify({ counts, limits }));
});

test("resolves equal distances across cells in declaration order", (): void => {
  const mesh: THREE.Mesh = new THREE.Mesh();
  const toMesh: THREE.Matrix4 = new THREE.Matrix4();
  const positions: number[] = [];
  const indices: number[] = [];
  const triangles: ILinkSurfaceTriangle[] = [];
  for (let i: number = 0; i < 64; ++i) {
    const x: number = i === 0 ? 2 : i === 1 ? 0 : 3 * i;
    positions.push(x, 0, 0, x, 1, 0, x, 0, 1);
    const corners: [number, number, number] = [3 * i, 3 * i + 1, 3 * i + 2];
    indices.push(...corners);
    triangles.push({ mesh, corners, toMesh });
  }
  const tree = AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy(positions, indices);
  const hits = anchorLayerVertices(tree, triangles, new Float64Array([1, 0.25, 0.25]));
  assert.equal(hits[0]!.triangle, triangles[0]);
  assert.deepEqual(hits[0]!.shares, [0.5, 0.25, 0.25]);
});

test("visits a later child whose nearer triangle improves the first child's farther result", (): void => {
  const mesh: THREE.Mesh = new THREE.Mesh();
  const toMesh: THREE.Matrix4 = new THREE.Matrix4();
  const positions: number[] = [];
  const indices: number[] = [];
  const triangles: ILinkSurfaceTriangle[] = [];
  const addTriangle = (
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    c: readonly [number, number, number],
  ): void => {
    const base: number = positions.length / 3;
    positions.push(...a, ...b, ...c);
    indices.push(base, base + 1, base + 2);
    triangles.push({ mesh, corners: [base, base + 1, base + 2], toMesh });
  };
  // Four far triangles in the first child; one near triangle in the second.
  addTriangle([0, 0, 0], [100, 0, 0], [0, 100, 0]);
  addTriangle([0, 0, 0], [1, 0, 0], [0, 1, 0]);
  addTriangle([1, 0, 0], [2, 0, 0], [1, 1, 0]);
  addTriangle([2, 0, 0], [3, 0, 0], [2, 1, 0]);
  addTriangle([100, 100, 0], [101, 100, 0], [100, 101, 0]);
  const tree = AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy(positions, indices);
  assert.ok(tree.leftChild[0]! >= 0 && tree.rightChild[0]! >= 0);
  assert.notEqual(tree.leftChild[0], tree.rightChild[0]);
  const visited: number[] = [];
  const order = new Proxy(tree.order, {
    get: (target, property): unknown => {
      const value: unknown = Reflect.get(target, property, target);
      if (typeof property === "string" && /^\d+$/u.test(property))
        visited.push(value as number);
      return value;
    },
  });
  const hits = anchorLayerVertices(
    { ...tree, order },
    triangles,
    new Float64Array([100, 100, 0]),
  );
  assert.equal(hits[0]!.triangle, triangles[4]);
  assert.deepEqual(hits[0]!.shares, [1, 0, 0]);
  assert.ok(visited.includes(4));
  assert.notEqual(visited[0], 4);
  assert.ok(visited.length >= 2);
});
