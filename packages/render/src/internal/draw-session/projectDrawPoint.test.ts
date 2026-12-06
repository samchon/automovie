import type { IAutoMovieInspectionTrail } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { projectDrawPoint } from "./projectDrawPoint";

// fov 90 and aspect 1: a point at depth d maps x / d onto the device x axis.
const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 1, 10);
camera.updateMatrixWorld();

test("projects a point in the frustum into the frame", () => {
  const projection: IAutoMovieInspectionTrail.IProjection = projectDrawPoint(camera, new THREE.Vector3(1, -1, -2));
  assert.equal(projection.status, "in-frame");
  assert.ok(projection.status !== "behind" && projection.status !== "unprojectable");
  assert.ok(Math.abs(projection.ndc.x - 0.5) < 1e-12);
  assert.ok(Math.abs(projection.ndc.y + 0.5) < 1e-12);
});

test("tells points outside the sides, beyond the depth range, behind or on the eye plane", () => {
  assert.equal(projectDrawPoint(camera, new THREE.Vector3(3, 0, -2)).status, "outside");
  assert.equal(projectDrawPoint(camera, new THREE.Vector3(0, 0, -20)).status, "depth-clipped");
  assert.equal(projectDrawPoint(camera, new THREE.Vector3(0, 0, 0.5)).status, "behind");
  assert.equal(projectDrawPoint(camera, new THREE.Vector3(1, 1, 0)).status, "unprojectable");
});
