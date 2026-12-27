import assert from "node:assert/strict";
import type * as THREE from "three";
import type { WebGLAttributes } from "three/src/renderers/webgl/WebGLAttributes.js";

import { digest } from "./digest.ts";

/**
 * Consume the installed Three version's matrix uploads in host memory.
 *
 * These bytes describe WebGL calls, never driver allocations or device time.
 * Each attribute has one destination even when two tiers use it.
 */
export function formationDelivery(
  Attributes: typeof WebGLAttributes,
  meshes: readonly THREE.InstancedMesh[],
) {
  const buffers = new Map<WebGLBuffer, Float32Array>();
  let current: WebGLBuffer;
  let bytes = 0;
  let calls = 0;
  let live = 0;
  let peak = 0;
  let allocated = 0;
  let freed = 0;
  const attributes = new Attributes({
    createBuffer: () => ({}),
    bindBuffer(_type: number, buffer: WebGLBuffer): void {
      current = buffer;
    },
    bufferData(_type: number, source: Float32Array): void {
      assert(!buffers.has(current), "Unexpected matrix reallocation");
      buffers.set(current, source.slice());
      ++allocated;
      bytes += source.byteLength;
      live += source.byteLength;
      peak = Math.max(peak, live);
      ++calls;
    },
    bufferSubData(_type: number, offset: number, source: Float32Array, start = 0, count = source.length - start): void {
      buffers.get(current)!.set(source.subarray(start, start + count), offset / source.BYTES_PER_ELEMENT);
      bytes += count * source.BYTES_PER_ELEMENT;
      ++calls;
    },
    deleteBuffer(buffer: WebGLBuffer): void {
      live -= buffers.get(buffer)!.byteLength;
      buffers.delete(buffer);
      ++freed;
    },
  } as unknown as WebGL2RenderingContext);
  // WebGLObjects releases an instance buffer when its mesh is disposed.
  for (const mesh of meshes) {
    function release(): void {
      mesh.removeEventListener("dispose", release);
      attributes.remove(mesh.instanceMatrix);
    }
    mesh.addEventListener("dispose", release);
  }
  return {
    submit(): void {
      for (const mesh of meshes) {
        if (!mesh.visible) continue;
        if (mesh.boundingSphere === null) mesh.computeBoundingSphere();
        attributes.update(mesh.instanceMatrix, 0);
      }
    },
    snapshot(): string {
      return digest(meshes.filter((mesh) => mesh.visible).map(({ instanceMatrix }) => {
        const received = buffers.get(attributes.get(instanceMatrix)!.buffer)!;
        assert.deepEqual(received, instanceMatrix.array);
        return digest(received);
      }));
    },
    stats() {
      return { bytes, calls, peak, retained: live, buffers: buffers.size, allocated, freed };
    },
  };
}
