import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { applySceneDeliveryCrop } from "./applySceneDeliveryCrop";

function camera(): THREE.PerspectiveCamera {
  return new THREE.PerspectiveCamera(40, 2, 0.1, 100);
}

describe("applySceneDeliveryCrop", (): void => {
  test("installs the crop as a view offset over a gate one unit tall and aspect wide", (): void => {
    const cropped: THREE.PerspectiveCamera = camera();
    applySceneDeliveryCrop(cropped, { left: 0.25, top: 0.1, right: 0.75, bottom: 0.9 });
    assert.deepEqual(
      cropped.view && {
        enabled: cropped.view.enabled,
        fullWidth: cropped.view.fullWidth,
        fullHeight: cropped.view.fullHeight,
        offsetX: cropped.view.offsetX,
        offsetY: cropped.view.offsetY,
        width: cropped.view.width,
        height: cropped.view.height,
      },
      { enabled: true, fullWidth: 2, fullHeight: 1, offsetX: 0.5, offsetY: 0.1, width: 1, height: 0.8 },
    );
  });

  test("updates the projection to show only the crop window", (): void => {
    const whole: THREE.PerspectiveCamera = camera();
    whole.updateProjectionMatrix();
    const cropped: THREE.PerspectiveCamera = camera();
    applySceneDeliveryCrop(cropped, { left: 0, top: 0, right: 0.5, bottom: 1 });
    // The left half of the gate fills the clip box: its centre moves to the old left quarter line.
    const point: THREE.Vector3 = new THREE.Vector3(-0.5, 0, -1).applyMatrix4(whole.projectionMatrix);
    const same: THREE.Vector3 = new THREE.Vector3(-0.5, 0, -1).applyMatrix4(cropped.projectionMatrix);
    assert.ok(Math.abs(same.x - (2 * point.x + 1)) < 1e-12);
  });

  test("clears any view offset for the whole gate or no crop", (): void => {
    for (const crop of [undefined, { left: 0, top: 0, right: 1, bottom: 1 }]) {
      const cleared: THREE.PerspectiveCamera = camera();
      applySceneDeliveryCrop(cleared, { left: 0.1, top: 0.1, right: 0.9, bottom: 0.9 });
      applySceneDeliveryCrop(cleared, crop);
      assert.equal(cleared.view?.enabled ?? false, false);
    }
  });

  test("cuts a crop that reaches past the gate and says so until another one is applied", (): void => {
    const cut: THREE.PerspectiveCamera = camera();
    applySceneDeliveryCrop(cut, { left: 0.5, top: -1, right: 2, bottom: 1 });
    assert.deepEqual([cut.view?.offsetX, cut.view?.offsetY, cut.view?.width, cut.view?.height], [1, 0, 1, 1]);
    assert.deepEqual(readDrawFaults(cut).map(({ code }) => code), ["crop-past-gate"]);
    applySceneDeliveryCrop(cut, { left: 0.5, top: 0, right: 1, bottom: 1 });
    assert.deepEqual(readDrawFaults(cut), []);
  });

  test("refuses a crop the engine does not admit and leaves the camera unchanged", (): void => {
    const kept: THREE.PerspectiveCamera = camera();
    assert.throws(() => applySceneDeliveryCrop(kept, { left: 0.6, top: 0, right: 0.4, bottom: 1 }), RangeError);
    assert.equal(kept.view, null);
  });
});
