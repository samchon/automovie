import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { trimDrawRange } from "./trimDrawRange";

/** Vertex v sits at (v, 0, 0); seven vertices, so the last triangle is partial. */
function strip(indexed: boolean): THREE.BufferGeometry {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(
    new Float32Array([0, 1, 2, 3, 4, 5, 6].flatMap((v: number): number[] => [v, 0, 0])), 3));
  if (indexed) geometry.setIndex([6, 5, 4, 3, 2, 1, 0]);
  geometry.addGroup(0, 3, 0);
  return geometry;
}

function xs(geometry: THREE.BufferGeometry): number[] {
  const position: THREE.BufferAttribute = geometry.getAttribute("position") as THREE.BufferAttribute;
  return geometry.index === null
    ? Array.from({ length: position.count }, (_: unknown, v: number): number => position.getX(v))
    : Array.from(geometry.index.array, (v: number): number => position.getX(v));
}

test("keeps exactly the whole triangles the renderer draws from a clamped range", () => {
  for (const indexed of [false, true])
    for (const [start, count, expected] of [
      [3, 3, indexed ? [3, 2, 1] : [3, 4, 5]],
      [1, 6, indexed ? [5, 4, 3, 2, 1, 0] : [1, 2, 3, 4, 5, 6]],
      [1, 5, indexed ? [5, 4, 3] : [1, 2, 3]],
      [-3, 6, indexed ? [6, 5, 4] : [0, 1, 2]],
      [0, Infinity, indexed ? [6, 5, 4, 3, 2, 1] : [0, 1, 2, 3, 4, 5]],
      [2, 2, []],
      [9, 3, []],
    ] as const) {
      const geometry: THREE.BufferGeometry = strip(indexed);
      geometry.setDrawRange(start, count);
      trimDrawRange(geometry);
      const label: string = `${indexed ? "indexed" : "non-indexed"} ${start}+${count}`;
      assert.deepEqual(xs(geometry), expected, label);
      assert.deepEqual(geometry.drawRange, { start: 0, count: Infinity }, label);
      assert.deepEqual(geometry.groups, [], label);
      if (indexed) assert.equal(geometry.getAttribute("position").count, 7, label);
      geometry.dispose();
    }
});

test("leaves a full whole-triangle range untouched", () => {
  for (const indexed of [false, true]) {
    const geometry: THREE.BufferGeometry = strip(indexed);
    if (indexed) geometry.setIndex([0, 1, 2, 3, 4, 5]);
    else geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(18), 3));
    const position: THREE.BufferAttribute = geometry.getAttribute("position") as THREE.BufferAttribute;
    const index: THREE.BufferAttribute | null = geometry.index;
    geometry.setDrawRange(0, 6);
    trimDrawRange(geometry);
    assert.equal(geometry.getAttribute("position"), position);
    assert.equal(geometry.index, index);
    assert.deepEqual(geometry.groups, [{ start: 0, count: 3, materialIndex: 0 }]);
    assert.deepEqual(geometry.drawRange, { start: 0, count: 6 });
    geometry.dispose();
  }
});

test("slices every non-indexed attribute in its own class without touching the source", () => {
  const halves: number[] = [0, 1, 2, 3, 4, 5].map((v: number): number => THREE.DataUtils.toHalfFloat(v));
  const shared: Float32Array = new Float32Array([0, 1, 2, 3, 4, 5].flatMap((v: number): number[] => [v, 10 + v]));
  const source: THREE.BufferGeometry = new THREE.BufferGeometry();
  source.setAttribute("position", new THREE.Float16BufferAttribute(halves.flatMap((h: number): number[] => [h, 0, 0]), 3));
  source.setAttribute("color", new THREE.BufferAttribute(new Uint8Array([0, 1, 2, 3, 4, 5].map((v: number): number => v * 40)), 1, true));
  source.setAttribute("uv", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(shared, 2), 1, 1));
  source.setDrawRange(3, 3);
  const geometry: THREE.BufferGeometry = source.clone();
  trimDrawRange(geometry);

  const position: THREE.BufferAttribute = geometry.getAttribute("position") as THREE.BufferAttribute;
  assert.ok(position instanceof THREE.Float16BufferAttribute);
  assert.deepEqual([0, 1, 2].map((v: number): number => position.getX(v)), [3, 4, 5]);
  const color: THREE.BufferAttribute = geometry.getAttribute("color") as THREE.BufferAttribute;
  assert.ok(color.array instanceof Uint8Array);
  assert.equal(color.normalized, true);
  assert.deepEqual(Array.from(color.array), [120, 160, 200]);
  assert.deepEqual(Array.from(geometry.getAttribute("uv").array), [13, 14, 15]);
  assert.deepEqual(source.drawRange, { start: 3, count: 3 });
  assert.equal(source.getAttribute("position").count, 6);
  assert.deepEqual(Array.from(shared), [0, 10, 1, 11, 2, 12, 3, 13, 4, 14, 5, 15]);
  geometry.dispose();
  source.dispose();
});
