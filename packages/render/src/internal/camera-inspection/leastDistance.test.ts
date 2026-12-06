import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { degreeLabel } from "./degreeLabel";
import { flipCameraPlane } from "./flipCameraPlane";
import { leastDistance } from "./leastDistance";
import { outsidePlane } from "./outsidePlane";

const box: THREE.Box3 = new THREE.Box3(new THREE.Vector3(-1, 0, 2), new THREE.Vector3(1, 3, 4));

test("the least signed distance of a box to a plane is at its corner farthest against the normal", () => {
  // The plane z = 1 facing plus z: the box's nearest face is z = 2.
  assert.equal(leastDistance(box, new THREE.Plane(new THREE.Vector3(0, 0, 1), -1)), 1);
  // Facing minus x through x = 0: the corner at x = 1 lies one metre behind.
  assert.equal(leastDistance(box, new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)), -1);
});

test("a box is outside a plane only when even its farthest corner is behind it", () => {
  assert.equal(outsidePlane(box, new THREE.Plane(new THREE.Vector3(0, 0, 1), -5)), true);
  assert.equal(outsidePlane(box, new THREE.Plane(new THREE.Vector3(0, 0, 1), -4)), false);
  assert.equal(outsidePlane(box, new THREE.Plane(new THREE.Vector3(0, 0, 1), -3)), false);
});

test("flips a plane without changing it, and labels whole degrees in three digits", () => {
  const plane: THREE.Plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 2);
  const flipped: THREE.Plane = flipCameraPlane(plane);
  assert.deepEqual([flipped.normal.toArray(), flipped.constant], [[-0, -1, -0], -2]);
  assert.deepEqual([plane.normal.toArray(), plane.constant], [[0, 1, 0], 2]);
  assert.equal(degreeLabel(45), "045");
  assert.equal(degreeLabel(-7.6), "n008");
  assert.equal(degreeLabel(180), "180");
});
