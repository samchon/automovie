import { AutoMovieRenderSubjectViewpoint } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderSubjectViewpoint", (): void => {
  test("keys a subject and poses a camera through the package entry", (): void => {
    const subject = { kind: "part", id: "a@b", revision: "c" } as const;
    const key: string = AutoMovieRenderSubjectViewpoint.autoMovieViewerSubjectKey(subject);
    assert.equal(key, "part:a@b@c");
    assert.deepEqual(AutoMovieRenderSubjectViewpoint.parseAutoMovieViewerSubjectKey(key), subject);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    AutoMovieRenderSubjectViewpoint.applyAutoMovieViewerSubjectPose(camera, {
      position: { x: 0, y: 0, z: 5 },
      target: { x: 0, y: 0, z: 0 },
      lens: { fovDeg: 40, aspect: 2 },
      near: 0.5,
      far: 80,
    });
    assert.deepEqual([camera.position.z, camera.fov, camera.aspect, camera.near, camera.far], [5, 40, 2, 0.5, 80]);
  });
});
