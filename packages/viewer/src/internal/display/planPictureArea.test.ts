import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { planPictureArea } from "./planPictureArea";

describe("planPictureArea", (): void => {
  /** A camera of no class whose picture is twice as wide as high. */
  function custom(): THREE.Camera {
    const camera: THREE.Camera = new THREE.Camera();
    camera.projectionMatrix.makePerspective(-2, 2, 1, -1, 1, 10);
    return camera;
  }

  test("puts bars beside a picture on a wide canvas and above it on a high one", (): void => {
    assert.deepEqual(planPictureArea({ camera: custom() }, 500, 100), { x: 150, y: 0, width: 200, height: 100 });
    assert.deepEqual(planPictureArea({ camera: custom() }, 200, 300), { x: 0, y: 100, width: 200, height: 100 });
  });

  test("fills the canvas for a camera that takes its shape, by class or by owner", (): void => {
    assert.equal(planPictureArea({ camera: new THREE.PerspectiveCamera(50, 1) }, 500, 100), null);
    assert.equal(planPictureArea({ camera: new THREE.OrthographicCamera() }, 500, 100), null);
    assert.equal(planPictureArea({ camera: custom(), resize: (): void => {} }, 500, 100), null);
  });

  test("fills the canvas for a projection turned on its side", (): void => {
    const camera: THREE.Camera = custom();
    camera.projectionMatrix.premultiply(new THREE.Matrix4().set(0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1));
    assert.equal(planPictureArea({ camera }, 500, 100), null);
  });
});
