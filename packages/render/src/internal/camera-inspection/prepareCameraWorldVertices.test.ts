import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { ICameraWorldVertexCache } from "./ICameraWorldVertexCache";
import { createCameraWorldVertexCache } from "./createCameraWorldVertexCache";
import { prepareCameraWorldVertices } from "./prepareCameraWorldVertices";

describe("prepareCameraWorldVertices", (): void => {
  test("transforms each shared stock vertex once for two readers of one placement", (): void => {
    const { mesh, index, reads, dispose } = countedBox();
    try {
      const unique: number[] = [...new Set(index.array)];
      // Each face of a 4-segment box has a 5 × 5 vertex grid.
      assert.equal(unique.length, 6 * 5 * 5);

      // The per-check readers each transform every touched vertex.
      const separate = [
        prepareCameraWorldVertices(mesh, index),
        prepareCameraWorldVertices(mesh, index),
      ];
      reads.count = 0;
      for (const read of separate) for (const vertex of index.array) read(vertex, new THREE.Vector3());
      assert.equal(reads.count, 2 * unique.length * 3);

      let placed: ICameraWorldVertexCache | undefined;
      let opens: number = 0;
      const open = (vertexCount: number): ICameraWorldVertexCache => {
        ++opens;
        return (placed ??= createCameraWorldVertexCache(vertexCount));
      };
      const shared = [
        prepareCameraWorldVertices(mesh, index, open),
        prepareCameraWorldVertices(mesh, index, open),
      ];
      reads.count = 0;
      for (const read of shared) for (const vertex of index.array) read(vertex, new THREE.Vector3());
      assert.equal(reads.count, unique.length * 3);
      assert.equal(opens, 2);
      assert.equal(placed!.seen.filter((seen: number): boolean => seen === 1).length, unique.length);
    } finally {
      dispose();
    }
  });

  test("returns the world position bit for bit with or without sharing", (): void => {
    const { mesh, index, dispose } = countedBox();
    try {
      const shared = prepareCameraWorldVertices(mesh, index, createCameraWorldVertexCache);
      const plain = prepareCameraWorldVertices(mesh, index);
      const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = mesh.geometry.attributes.position;
      assert.ok(position instanceof THREE.BufferAttribute);
      for (const vertex of new Set(index.array)) {
        const expected: THREE.Vector3 = new THREE.Vector3()
          .fromBufferAttribute(position, vertex)
          .applyMatrix4(mesh.matrixWorld);
        for (const read of [shared, plain, shared]) {
          const got: THREE.Vector3 = new THREE.Vector3();
          read(vertex, got);
          for (const axis of ["x", "y", "z"] as const) assert.ok(Object.is(got[axis], expected[axis]), `${vertex} ${axis}`);
        }
      }
    } finally {
      dispose();
    }
  });

  test("keeps a custom vertex reader in submitted order and never opens the share", (): void => {
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(2, 1, 1, 1, 1, 1);
    const mesh: RecordingMesh = new RecordingMesh(geometry);
    placeBox(mesh);
    const index: THREE.BufferAttribute | null = geometry.getIndex();
    assert.ok(index !== null);
    let opens: number = 0;
    try {
      const read = prepareCameraWorldVertices(mesh, index, (vertexCount: number): ICameraWorldVertexCache => {
        ++opens;
        return createCameraWorldVertexCache(vertexCount);
      });
      const order: number[] = [3, 1, 3, 0];
      for (const vertex of order) read(vertex, new THREE.Vector3());
      assert.deepEqual(mesh.reads, order);
      assert.equal(opens, 0);
    } finally {
      geometry.dispose();
    }
  });

  test("reads non-indexed and morphed geometry on every call", (): void => {
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    geometry.morphAttributes.position = [geometry.attributes.position.clone()];
    const mesh: THREE.Mesh = new THREE.Mesh(geometry);
    placeBox(mesh);
    let opens: number = 0;
    const open = (vertexCount: number): ICameraWorldVertexCache => {
      ++opens;
      return createCameraWorldVertexCache(vertexCount);
    };
    try {
      const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.attributes.position;
      for (const index of [geometry.getIndex(), null]) {
        const read = prepareCameraWorldVertices(mesh, index, open);
        const [before, after]: THREE.Vector3[] = [new THREE.Vector3(), new THREE.Vector3()];
        read(0, before!);
        // The placement turns and shifts, so a metre stays a metre.
        position.setX(0, position.getX(0) + 1);
        read(0, after!);
        assert.ok(Math.abs(after!.distanceTo(before!) - 1) < 1e-6);
      }
      assert.equal(opens, 0);
    } finally {
      geometry.dispose();
    }
  });
});

/** A custom vertex reader, as an authored subclass supplies one. */
class RecordingMesh extends THREE.Mesh {
  public readonly reads: number[] = [];

  public override getVertexPosition(index: number, target: THREE.Vector3): THREE.Vector3 {
    this.reads.push(index);
    return super.getVertexPosition(index, target);
  }
}

interface ICountedBox {
  mesh: THREE.Mesh;
  index: THREE.BufferAttribute;
  reads: { count: number };
  dispose(): void;
}

function countedBox(): ICountedBox {
  const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(2, 1, 1, 4, 4, 4);
  const mesh: THREE.Mesh = new THREE.Mesh(geometry);
  placeBox(mesh);
  const index: THREE.BufferAttribute | null = geometry.getIndex();
  assert.ok(index !== null);
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.attributes.position;
  assert.ok(position instanceof THREE.BufferAttribute);
  const reads: { count: number } = { count: 0 };
  // Count element reads of the stock attribute's own array.
  position.array = new Proxy(position.array, {
    get(array: THREE.TypedArray, key: string | symbol): unknown {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads.count;
      return Reflect.get(array, key, array);
    },
  });
  return { mesh, index, reads, dispose: (): void => geometry.dispose() };
}

function placeBox(mesh: THREE.Mesh): void {
  mesh.position.set(0.75, 0, -1);
  mesh.rotation.set(0.3, -0.2, 0.1);
  mesh.updateMatrixWorld(true);
}
