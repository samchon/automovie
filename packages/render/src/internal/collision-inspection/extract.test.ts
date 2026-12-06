import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { ITopologyInput } from "./ITopologyInput";
import { extract } from "./extract";
import { isClosed } from "./isClosed";

const positions: THREE.BufferAttribute = new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]), 3);
const tetrahedron: number[] = [0, 2, 1, 0, 1, 3, 1, 2, 3, 0, 3, 2];

function input(index: THREE.BufferAttribute | null, start: number, count: number, source: THREE.BufferAttribute = positions): ITopologyInput {
  return {
    positions: source,
    positionArray: source.array,
    positionsVersion: source.version,
    positionStride: undefined,
    positionOffset: undefined,
    positionCount: source.count,
    positionItemSize: source.itemSize,
    positionNormalized: source.normalized,
    index,
    indexArray: index?.array,
    indexVersion: index?.version,
    indexCount: index?.count,
    indexItemSize: index?.itemSize,
    indexNormalized: index?.normalized,
    start,
    count,
  };
}

test("reads the indexed triangles of a draw range with their bounds and closure", () => {
  const index: THREE.BufferAttribute = new THREE.BufferAttribute(new Uint16Array(tetrahedron), 1);
  const topology: ICollisionTopology | null = extract(input(index, 0, 12));
  assert.ok(topology !== null);
  assert.deepEqual([...topology.triangles], tetrahedron);
  assert.deepEqual(topology.bounds.min.toArray(), [0, 0, 0]);
  assert.deepEqual(topology.bounds.max.toArray(), [1, 1, 1]);
  assert.equal(topology.closed, true);
  const open: ICollisionTopology | null = extract(input(index, 3, 100));
  assert.deepEqual([...(open?.triangles ?? [])], tetrahedron.slice(3));
  assert.equal(open?.closed, false);
});

test("reads a non-indexed range as consecutive vertices", () => {
  const topology: ICollisionTopology | null = extract(input(null, 0, 3));
  assert.deepEqual([...(topology?.triangles ?? [])], [0, 1, 2]);
});

test("refuses a range off the triangle grid, an empty range, a foreign layout or an index past the vertices", () => {
  const index: THREE.BufferAttribute = new THREE.BufferAttribute(new Uint16Array(tetrahedron), 1);
  assert.equal(extract(input(index, 1, 3)), null);
  assert.equal(extract(input(index, 12, 3)), null);
  assert.equal(extract(input(index, 0, 4)), null);
  assert.equal(extract(input(index, 0, 12, new THREE.BufferAttribute(new Float32Array(8), 2))), null);
  assert.equal(extract(input(new THREE.BufferAttribute(new Uint16Array([0, 1, 9]), 1), 0, 3)), null);
});

test("closes only a balanced shell of at least four faces, welding coincident corners", () => {
  const bounds: THREE.Box3 = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 1, 1));
  assert.equal(isClosed(positions, new Uint32Array(tetrahedron), bounds), true);
  assert.equal(isClosed(positions, new Uint32Array(tetrahedron.slice(0, 9)), bounds), false);
  const doubled: THREE.BufferAttribute = new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1]), 3);
  assert.equal(isClosed(doubled, new Uint32Array([0, 2, 1, 0, 1, 4, 1, 2, 3, 0, 3, 2]), bounds), true);
});
