import type { IAutoMovieRigidTransform, IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test, vi } from "vitest";

import { markShape } from "./markShape";

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

/** A box whose underside stands at a height over a floor. */
const FOOT: IAutoMovieRigSolid = {
  kind: "box", id: "foot", material: "skin",
  transform: { position: { x: 0, y: 0.05, z: 0 }, rotation: UPRIGHT }, halfExtents: { x: 0.15, y: 0.05, z: 0.05 },
};

test("shades the corners about a dent as the whole surface would be, and reads no others", (): void => {
  const at = (y: number): IAutoMovieRigidTransform => ({ position: { x: 0.5, y, z: 0 }, rotation: UPRIGHT });
  const floor: THREE.BufferGeometry = new THREE.PlaneGeometry(4, 4, 40, 40).rotateX(-Math.PI / 2);
  // The turn leaves a rounding in the heights and the normals of the plane.
  for (let i: number = 0; i < floor.attributes.position!.count; ++i) {
    floor.attributes.position!.setY(i, 0);
    floor.attributes.normal!.setXYZ(i, 0, 1, 0);
  }
  let shown: THREE.BufferGeometry = floor;
  const { draw, errors } = markShape({ rest: floor, show: (geometry): void => { shown = geometry; } }, {
    seconds: [0, 1], greatest: 0.1, keeps: 1, presses: [{ solid: FOOT, places: [at(0.2), at(-0.02)] }],
  });
  assert.deepEqual(errors, []);
  const { position, normal } = shown.attributes as Record<string, THREE.BufferAttribute>;
  const whole = vi.spyOn(THREE.BufferGeometry.prototype, "computeVertexNormals");
  const reads = vi.spyOn(THREE.Vector3.prototype, "fromBufferAttribute");
  try {
    draw(1);
    assert.equal(whole.mock.calls.length, 0);
    // Three corners to a triangle and one normal to a corner, about the dent alone.
    assert.ok(reads.mock.calls.length > 0 && reads.mock.calls.length < shown.index!.count / 2);
  } finally {
    whole.mockRestore();
    reads.mockRestore();
  }
  assert.ok(Math.min(...Array.from({ length: position!.count }, (_, i): number => position!.getY(i))) < -0.019);
  const drawn: Float32Array = Float32Array.from(normal!.array);
  shown.computeVertexNormals();
  assert.ok(drawn.every((value, i): boolean => value === normal!.array[i]));
});

test("queues only moved and bent vertex ranges for GPU upload", (): void => {
  const at = (y: number): IAutoMovieRigidTransform => ({ position: { x: 0.5, y, z: 0 }, rotation: UPRIGHT });
  const floor: THREE.BufferGeometry = new THREE.PlaneGeometry(4, 4, 40, 40).rotateX(-Math.PI / 2);
  for (let i: number = 0; i < floor.attributes.position!.count; ++i) {
    floor.attributes.position!.setY(i, 0);
    floor.attributes.normal!.setXYZ(i, 0, 1, 0);
  }
  let shown: THREE.BufferGeometry = floor;
  const { draw } = markShape({ rest: floor, show: (geometry): void => { shown = geometry; } }, {
    seconds: [0, 1], greatest: 0.1, keeps: 1, presses: [{ solid: FOOT, places: [at(0.2), at(-0.02)] }],
  });
  const position = shown.attributes.position as THREE.BufferAttribute;
  const normal = shown.attributes.normal as THREE.BufferAttribute;
  const beforePos: Float32Array = Float32Array.from(position.array);
  const beforeNorm: Float32Array = Float32Array.from(normal.array);

  draw(1);
  assert.ok(position.updateRanges.length > 0);
  assert.ok(normal.updateRanges.length > 0);
  const posFloats: number = position.updateRanges.reduce((sum, r) => sum + r.count, 0);
  const normFloats: number = normal.updateRanges.reduce((sum, r) => sum + r.count, 0);
  assert.ok(posFloats < position.array.length / 4, `position floats ${posFloats} of ${position.array.length}`);
  assert.ok(normFloats < normal.array.length / 4, `normal floats ${normFloats} of ${normal.array.length}`);
  for (let i: number = 0; i < position.array.length; ++i) {
    if (position.array[i] !== beforePos[i])
      assert.ok(position.updateRanges.some((r) => i >= r.start && i < r.start + r.count));
    if (normal.array[i] !== beforeNorm[i])
      assert.ok(normal.updateRanges.some((r) => i >= r.start && i < r.start + r.count));
  }
  position.onUploadCallback();
  normal.onUploadCallback();
  assert.deepEqual(position.updateRanges, []);
  assert.deepEqual(normal.updateRanges, []);
});
