import type { IAutoMovieDeliveryCrop } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applySceneDeliveryCrop } from "./applySceneDeliveryCrop";
import { readSceneDeliveryCrop } from "./readSceneDeliveryCrop";

describe("readSceneDeliveryCrop", (): void => {
  test("reads back the crop applySceneDeliveryCrop installed", (): void => {
    const crop: IAutoMovieDeliveryCrop = { left: 0.25, top: 0.125, right: 0.75, bottom: 0.875 };
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 2);
    applySceneDeliveryCrop(camera, crop);
    assert.deepEqual(readSceneDeliveryCrop(camera), crop);
  });

  test("normalizes a view offset set in pixels", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 16 / 9);
    camera.setViewOffset(1920, 1080, 480, 270, 960, 540);
    assert.deepEqual(readSceneDeliveryCrop(camera), { left: 0.25, top: 0.25, right: 0.75, bottom: 0.75 });
  });

  test("reads nothing without a view, with a disabled one, or for a view of the whole gate", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    assert.equal(readSceneDeliveryCrop(camera), undefined);
    camera.setViewOffset(100, 50, 10, 10, 50, 25);
    camera.clearViewOffset();
    assert.equal(readSceneDeliveryCrop(camera), undefined);
    camera.setViewOffset(100, 50, 0, 0, 100, 50);
    assert.equal(readSceneDeliveryCrop(camera), undefined);
  });

  test("refuses a view offset that reaches outside the gate", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    camera.setViewOffset(100, 50, 60, 0, 60, 50);
    assert.throws(() => readSceneDeliveryCrop(camera), RangeError);
  });
});
