import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clipBox } from "./clipBox";

function keys(points: THREE.Vector3[]): string[] {
  return points.map((point: THREE.Vector3): string => point.toArray().join(",")).sort();
}

test("keeps the whole box in front of the plane", () => {
  const box: THREE.Box3 = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 1, 1));
  const points: THREE.Vector3[] = clipBox(box, new THREE.Plane(new THREE.Vector3(1, 0, 0), 5));
  assert.equal(points.length, 8);
});

test("keeps the corners in front and adds the crossings of each cut edge", () => {
  const box: THREE.Box3 = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(2, 1, 1));
  // x >= 1.5 keeps the four max-x corners and crosses the four x edges at x = 1.5.
  const points: THREE.Vector3[] = clipBox(box, new THREE.Plane(new THREE.Vector3(1, 0, 0), -1.5));
  assert.deepEqual(keys(points), [
    "1.5,0,0", "1.5,0,1", "1.5,1,0", "1.5,1,1",
    "2,0,0", "2,0,1", "2,1,0", "2,1,1",
  ]);
});

test("leaves nothing of a box behind the plane", () => {
  const box: THREE.Box3 = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 1, 1));
  assert.deepEqual(clipBox(box, new THREE.Plane(new THREE.Vector3(0, 1, 0), -3)), []);
});
