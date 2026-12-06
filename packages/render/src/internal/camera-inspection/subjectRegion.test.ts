import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICameraOcclusionRegion } from "./ICameraOcclusionRegion";
import { subjectRegion } from "./subjectRegion";

test("pads the subjects' device range by two pixels and snaps it to the sample grid", () => {
  // x in [-0.5, 0.5] of 100 pixels is [25, 75]; padded [23, 77]; snapped to even [22, 78].
  const region: ICameraOcclusionRegion | undefined = subjectRegion(
    { min: new THREE.Vector3(-0.5, 0, 0), max: new THREE.Vector3(0.5, 1, 0) },
    100,
    50,
    2,
  );
  assert.deepEqual(region, { x: 22, y: 22, width: 56, height: 28 });
  assert.deepEqual(subjectRegion({ min: new THREE.Vector3(-0.5, 0, 0), max: new THREE.Vector3(0.5, 1, 0) }, 100, 50, 1), { x: 23, y: 23, width: 54, height: 27 });
});

test("clamps the region to the sample and has none for subjects off it", () => {
  assert.deepEqual(subjectRegion({ min: new THREE.Vector3(-3, -3, 0), max: new THREE.Vector3(3, 3, 0) }, 10, 10, 1), { x: 0, y: 0, width: 10, height: 10 });
  assert.equal(subjectRegion({ min: new THREE.Vector3(2, 0, 0), max: new THREE.Vector3(3, 0.5, 0) }, 10, 10, 1), undefined);
});
