import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderSubjectViewpoint } from "../index";

describe("AutoMovieRenderSubjectViewpoint", (): void => {
  test("applyViewerSubjectPose writes a pose onto a perspective camera", (): void => {
    /** Tolerance of the camera's look direction. */
    const DIRECTION_TOLERANCE: number = 1e-9;

    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    AutoMovieRenderSubjectViewpoint.applyAutoMovieViewerSubjectPose(camera, {
      position: { x: 0, y: 0, z: 5 },
      target: { x: 0, y: 0, z: 0 },
      lens: { fovDeg: 40, aspect: 2 },
      near: 0.5,
      far: 80,
    });
    assert.deepEqual(
      [
        camera.position.toArray(),
        camera.fov,
        camera.aspect,
        camera.near,
        camera.far,
      ],
      [[0, 0, 5], 40, 2, 0.5, 80],
      "camera",
    );
    assert.equal(
      camera
        .getWorldDirection(new THREE.Vector3())
        .distanceTo(new THREE.Vector3(0, 0, -1)) < DIRECTION_TOLERANCE,
      true,
      "direction",
    );
  });

  test("adds an optional revision to the viewer subject key", (): void => {
    assert.deepEqual(
      [
        AutoMovieRenderSubjectViewpoint.autoMovieViewerSubjectKey({
          kind: "model",
          id: "hero",
          revision: null,
        }),
        AutoMovieRenderSubjectViewpoint.autoMovieViewerSubjectKey({
          kind: "part",
          id: "a@b",
          revision: "c",
        }),
      ],
      ["model:hero", "part:a@b@c"],
      "keys",
    );
  });
});
