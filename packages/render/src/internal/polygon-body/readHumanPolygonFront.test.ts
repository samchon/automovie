import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanPolygonFront } from "./readHumanPolygonFront";

describe("readHumanPolygonFront", (): void => {
  test("reads the furthest +X surface crossed at a height and side position", (): void => {
    // A 2 m cube shifted 0.5 m forward: its front face is at x = 1.5.
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(2, 2, 2).translate(0.5, 0, 0);
    geometry.computeBoundingBox();
    const bounds: THREE.Box3 = geometry.boundingBox ?? new THREE.Box3();
    assert.equal(readHumanPolygonFront(geometry, bounds, 0.25, -0.5), 1.5);
  });

  test("returns undefined where no surface lies at that height and side", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(2, 2, 2);
    geometry.computeBoundingBox();
    assert.equal(readHumanPolygonFront(geometry, geometry.boundingBox ?? new THREE.Box3(), 0, 3), undefined);
  });
});
