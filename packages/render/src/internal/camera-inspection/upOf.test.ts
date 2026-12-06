import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { aimInspectionCamera } from "./aimInspectionCamera";
import { upOf } from "./upOf";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

test("a viewpoint off the poles keeps world up", () => {
  assert.deepEqual(upOf({ id: "front", azimuthDeg: 30, elevationDeg: 45, distanceFactor: 1 }), {
    x: 0,
    y: 1,
    z: 0,
  });
});

test("the top view's picture-up is minus z and the bottom view's plus z at azimuth zero", () => {
  const top: IAutoMovieVector3 = upOf({ id: "top", azimuthDeg: 0, elevationDeg: 90, distanceFactor: 1 });
  near(top.x, 0);
  assert.equal(top.y, 0);
  near(top.z, -1);
  const bottom: IAutoMovieVector3 = upOf({ id: "bottom", azimuthDeg: 0, elevationDeg: -90, distanceFactor: 1 });
  near(bottom.x, 0);
  near(bottom.z, 1);
  // A quarter turn of azimuth turns the top view's up from minus z to minus x.
  const turned: IAutoMovieVector3 = upOf({ id: "top", azimuthDeg: 90, elevationDeg: 90, distanceFactor: 1 });
  near(turned.x, -1);
  near(turned.z, 0);
});

test("aims a camera from its position at its target with the given up", () => {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  aimInspectionCamera(camera, { x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
  const forward: THREE.Vector3 = camera.getWorldDirection(new THREE.Vector3());
  near(forward.x, 0);
  near(forward.y, 0);
  near(forward.z, -1);
  assert.deepEqual(new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld).toArray(), [0, 0, 5]);
  // Looking straight down with minus z up puts plus x on the picture's right.
  aimInspectionCamera(camera, { x: 0, y: 5, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 });
  const right: THREE.Vector3 = new THREE.Vector3(1, 0, 0).transformDirection(camera.matrixWorld);
  near(right.x, 1);
  near(right.z, 0);
});
