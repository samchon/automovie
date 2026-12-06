import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { projectedArea } from "./projectedArea";
import { projectedRectangle } from "./projectedRectangle";
import type { ICameraPixelRectangle } from "./ICameraPixelRectangle";

test("measures the projected area of the counted polygon by the shoelace", () => {
  const square: THREE.Vector3[] = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(1, 1, 0),
    new THREE.Vector3(0, 1, 0),
  ];
  const scratch: THREE.Vector3[] = square.map((): THREE.Vector3 => new THREE.Vector3());
  assert.equal(projectedArea(square, 4, new THREE.Matrix4(), scratch), 1);
  assert.equal(projectedArea(square, 4, new THREE.Matrix4().makeScale(2, 3, 1), scratch), 6);
  // The first three vertices make half the square, whatever their winding.
  assert.equal(projectedArea(square.slice().reverse(), 3, new THREE.Matrix4(), scratch), 0.5);
});

test("bounds the projected box inside the device square", () => {
  const rectangle: ICameraPixelRectangle = projectedRectangle(
    new THREE.Box3(new THREE.Vector3(-0.5, -2, 0), new THREE.Vector3(0.25, 0.5, 1)),
    new THREE.Matrix4(),
  );
  assert.deepEqual(rectangle, { minX: -0.5, minY: -1, maxX: 0.25, maxY: 0.5 });
});

test("covers the whole picture when a corner is behind the camera", () => {
  const projection: THREE.Matrix4 = new THREE.PerspectiveCamera(90, 1, 1, 10).projectionMatrix;
  assert.deepEqual(
    projectedRectangle(new THREE.Box3(new THREE.Vector3(-1, -1, -5), new THREE.Vector3(1, 1, 1)), projection),
    { minX: -1, minY: -1, maxX: 1, maxY: 1 },
  );
});
