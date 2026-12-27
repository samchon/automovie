import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieCamera } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { applySceneDeliveryCrop } from "../camera-inspection/applySceneDeliveryCrop";
import { fitCameraAspect } from "../camera-inspection/fitCameraAspect";
import { PanoramaCamera } from "./PanoramaCamera";
import { buildCamera } from "./buildCamera";

function build(projection?: IAutoMovieCamera["projection"]): THREE.Camera {
  const camera: THREE.Camera = buildCamera({
    id: "main",
    transform: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    fovY: 90,
    near: 0.1,
    far: 100,
    depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
    ...(projection === undefined ? {} : { projection }),
  });
  fitCameraAspect(camera, 2);
  camera.updateMatrixWorld(true);
  return camera;
}

function near(actual: THREE.Vector3, x: number, y: number): void {
  assert.ok(AutoMovieGeometryMath.hypot(actual.x - x, actual.y - y) < 1e-9, `${actual.x}, ${actual.y}`);
}

describe("buildCamera", (): void => {
  test("moves the frame of a shifted perspective by shares of its height", (): void => {
    // At 10 m the picture is 20 m high and 40 m wide, and its middle 5 m to the
    // right and 10 m up.
    const camera: THREE.Camera = build({ type: "perspective", shiftX: 0.25, shiftY: 0.5 });
    near(new THREE.Vector3(5, 10, -10).project(camera), 0, 0);
    near(new THREE.Vector3(25, 20, -10).project(camera), 1, 1);
    near(new THREE.Vector3(5, 10, -10).project(camera.clone()), 0, 0);
  });

  test("keeps the shift within a window of the picture", (): void => {
    const camera: THREE.Camera = build({ type: "perspective", shiftY: 0.5 });
    assert.ok(camera instanceof THREE.PerspectiveCamera);
    applySceneDeliveryCrop(camera, { left: 0.5, top: 0, right: 1, bottom: 0.5 });
    near(new THREE.Vector3(0, 10, -10).project(camera), -1, -1);
    near(new THREE.Vector3(20, 20, -10).project(camera), 1, 1);
  });

  test("shows a height in metres at every depth with an orthographic camera", (): void => {
    const camera: THREE.Camera = build({ type: "orthographic", height: 4, shiftY: 0.5 });
    for (const depth of [-1, -50]) {
      near(new THREE.Vector3(4, 4, depth).project(camera), 1, 1);
      near(new THREE.Vector3(0, 2, depth).project(camera), 0, 0);
    }
  });

  test("sees each direction in a view of a panorama", (): void => {
    const camera: THREE.Camera = build({ type: "panorama" });
    assert.ok(camera instanceof PanoramaCamera);
    for (const direction of [[1, 0.2, 0.3], [-1, 0, 0.1], [0.1, 1, 0], [0.3, -1, 0.2], [0, 0.4, 1], [0, 0, -1]])
      assert.equal(
        camera.views().filter(({ camera: view }: PanoramaCamera.IView): boolean => {
          const { x, y, z }: THREE.Vector3 = new THREE.Vector3(...direction).project(view);
          return Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(z) < 1;
        }).length,
        1,
        String(direction),
      );
  });
});
