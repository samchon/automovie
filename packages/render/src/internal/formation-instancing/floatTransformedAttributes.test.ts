import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { floatTransformedAttributes } from "./floatTransformedAttributes";

test("decodes half-float vectors, including the tangent handedness, into Float32 values", () => {
  const half: (values: readonly number[]) => number[] = (values: readonly number[]): number[] =>
    values.map((value: number): number => THREE.DataUtils.toHalfFloat(value));
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float16BufferAttribute(half([1, 0.5, -2, 3, 0, 0.25]), 3));
  geometry.setAttribute("normal", new THREE.Float16BufferAttribute(half([0, 0, 1, 0, -1, 0]), 3));
  geometry.setAttribute("tangent", new THREE.Float16BufferAttribute(half([1, 0, 0, -1, 0, 1, 0, 1]), 4));

  floatTransformedAttributes(geometry);

  for (const [name, expected] of [
    ["position", [1, 0.5, -2, 3, 0, 0.25]],
    ["normal", [0, 0, 1, 0, -1, 0]],
    ["tangent", [1, 0, 0, -1, 0, 1, 0, 1]],
  ] as const) {
    const attribute: THREE.BufferAttribute = geometry.getAttribute(name) as THREE.BufferAttribute;
    assert.ok(attribute.array instanceof Float32Array, name);
    assert.equal(attribute instanceof THREE.Float16BufferAttribute, false, name);
    assert.equal(attribute.normalized, false, name);
    assert.deepEqual(Array.from(attribute.array), expected, name);
  }
  geometry.dispose();
});

test("keeps plain Float32 attributes and decodes normalized integer ones, interleaved or not", () => {
  const plain: THREE.BufferAttribute = new THREE.BufferAttribute(new Float32Array([1, 2, 3]), 3);
  const plainShared: THREE.InterleavedBufferAttribute = new THREE.InterleavedBufferAttribute(
    new THREE.InterleavedBuffer(new Float32Array([9, 0, 0, 1, 7]), 5), 3, 1);
  const packed: Int8Array = new Int8Array([5, 127, 0, -127, 5]);
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", plain);
  geometry.setAttribute("normal", plainShared);
  geometry.setAttribute("tangent", new THREE.InterleavedBufferAttribute(
    new THREE.InterleavedBuffer(packed, 5), 4, 1, true));

  floatTransformedAttributes(geometry);

  assert.equal(geometry.getAttribute("position"), plain);
  assert.equal(geometry.getAttribute("normal"), plainShared);
  const tangent: THREE.BufferAttribute = geometry.getAttribute("tangent") as THREE.BufferAttribute;
  assert.ok(tangent.array instanceof Float32Array);
  assert.equal(tangent.normalized, false);
  assert.deepEqual(Array.from(tangent.array), [1, 0, -1, Math.fround(5 / 127)]);
  assert.deepEqual(Array.from(packed), [5, 127, 0, -127, 5]);

  const quantized: THREE.BufferGeometry = new THREE.BufferGeometry();
  quantized.setAttribute("position", new THREE.BufferAttribute(new Uint16Array([0, 65535, 32768]), 3, true));
  floatTransformedAttributes(quantized);
  assert.deepEqual(
    Array.from(quantized.getAttribute("position").array),
    [0, 1, Math.fround(32768 / 65535)],
  );
  geometry.dispose();
  quantized.dispose();
});
