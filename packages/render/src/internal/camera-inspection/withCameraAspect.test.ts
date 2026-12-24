import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { withCameraAspect } from "./withCameraAspect";

test("lends a camera a picture's aspect and gives every number back", (): void => {
  for (const camera of [
    new THREE.PerspectiveCamera(50, 4 / 3, 0.1, 100),
    new THREE.OrthographicCamera(-1, 2, 1, -1, 0, 10),
  ]) {
    camera.updateProjectionMatrix();
    const before: string = JSON.stringify(camera.toJSON());
    const projection: number[] = [...camera.projectionMatrix.elements];
    const inverse: number[] = [...camera.projectionMatrixInverse.elements];
    const ratio: number = withCameraAspect(camera, 2, (): number => {
      const { elements } = camera.projectionMatrix;
      return elements[5]! / elements[0]!;
    });
    assert.ok(Math.abs(ratio - 2) < 1e-12);
    assert.throws(
      (): never =>
        withCameraAspect(camera, 3, (): never => {
          throw new Error("unread");
        }),
      /unread/u,
    );
    assert.equal(JSON.stringify(camera.toJSON()), before);
    assert.deepEqual(camera.projectionMatrix.elements, projection);
    assert.deepEqual(camera.projectionMatrixInverse.elements, inverse);
  }
});
