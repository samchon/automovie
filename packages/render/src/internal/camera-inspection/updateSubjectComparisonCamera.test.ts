import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { updateSubjectComparisonCamera } from "./updateSubjectComparisonCamera";

type Props = Parameters<typeof updateSubjectComparisonCamera>[0];

/** A perspective camera 10 metres up +Z, looking down -Z at the origin, 60 degrees tall and twice as wide. */
function source(): THREE.PerspectiveCamera {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 2, 0.5, 40);
  camera.position.set(0, 0, 10);
  camera.updateMatrixWorld(true);
  return camera;
}

describe("updateSubjectComparisonCamera", (): void => {
  test("frames the plane through the target exactly as the perspective sees it", (): void => {
    const perspective: THREE.PerspectiveCamera = source();
    const comparison: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 5);
    comparison.zoom = 4;
    const offset: THREE.Vector3 = new THREE.Vector3();
    updateSubjectComparisonCamera({ perspective, comparison, target: new THREE.Vector3(0, 0, 0), halfSeparation: 0.25, offset });
    // Half height at distance 10 under a 60 degree field is 10 * tan(30 degrees).
    const halfHeight: number = 10 * Math.tan(Math.PI / 6);
    assert.ok(Math.abs(comparison.top - halfHeight) < 1e-12);
    assert.ok(Math.abs(comparison.bottom + halfHeight) < 1e-12);
    assert.ok(Math.abs(comparison.right - 2 * halfHeight) < 1e-12);
    assert.ok(Math.abs(comparison.left + 2 * halfHeight) < 1e-12);
    assert.equal(comparison.near, 0.5);
    assert.equal(comparison.far, 40);
    assert.equal(comparison.zoom, 1);
    // The orthographic projection maps the frame's corner to the clip corner.
    const corner: THREE.Vector3 = new THREE.Vector3(2 * halfHeight, halfHeight, 0).applyMatrix4(comparison.matrixWorldInverse).applyMatrix4(comparison.projectionMatrix);
    assert.ok(Math.abs(corner.x - 1) < 1e-12 && Math.abs(corner.y - 1) < 1e-12);
  });

  test("places the comparison at the source's pose and offsets along the screen right by the half separation", (): void => {
    const perspective: THREE.PerspectiveCamera = source();
    perspective.position.set(3, 0, 0);
    perspective.lookAt(0, 0, 0);
    perspective.updateMatrixWorld(true);
    const comparison: THREE.OrthographicCamera = new THREE.OrthographicCamera();
    const offset: THREE.Vector3 = new THREE.Vector3();
    updateSubjectComparisonCamera({ perspective, comparison, target: new THREE.Vector3(0, 0, 0), halfSeparation: 0.5, offset });
    assert.ok(comparison.position.distanceTo(perspective.position) < 1e-12);
    assert.ok(comparison.quaternion.angleTo(perspective.quaternion) < 1e-12);
    // Standing on +X and looking at the origin, screen right is -Z.
    assert.ok(offset.distanceTo(new THREE.Vector3(0, 0, -0.5)) < 1e-12);
  });

  test("drops a view window the comparison held", (): void => {
    const perspective: THREE.PerspectiveCamera = source();
    const comparison: THREE.OrthographicCamera = new THREE.OrthographicCamera();
    comparison.setViewOffset(100, 100, 10, 10, 50, 50);
    updateSubjectComparisonCamera({ perspective, comparison, target: new THREE.Vector3(), halfSeparation: 1, offset: new THREE.Vector3() });
    assert.equal(comparison.view?.enabled ?? false, false);
  });

  test("reads the same view through rotated and scaled parents", (): void => {
    const plain: THREE.PerspectiveCamera = source();
    const hung: THREE.PerspectiveCamera = source();
    const arm: THREE.Object3D = new THREE.Object3D();
    const base: THREE.Object3D = new THREE.Object3D();
    base.rotation.set(0.3, -0.8, 0.1);
    base.scale.setScalar(3);
    arm.rotation.set(-0.2, 0.5, 0.9);
    arm.position.set(1, 2, 3);
    arm.scale.setScalar(0.5);
    base.add(arm.add(hung));
    hung.updateWorldMatrix(true, false);
    hung.matrixWorld.decompose(plain.position, plain.quaternion, new THREE.Vector3());
    const target: THREE.Vector3 = new THREE.Vector3(0.5, -0.25, -8).applyMatrix4(
      new THREE.Matrix4().compose(plain.position, plain.quaternion, new THREE.Vector3(1, 1, 1)),
    );
    const read = (perspective: THREE.PerspectiveCamera): number[] => {
      const comparison: THREE.OrthographicCamera = new THREE.OrthographicCamera();
      comparison.scale.set(1, 2, 1);
      const offset: THREE.Vector3 = new THREE.Vector3();
      updateSubjectComparisonCamera({ perspective, comparison, target, halfSeparation: 1, offset });
      return [...comparison.matrixWorld.elements, ...comparison.projectionMatrix.elements, ...offset];
    };
    const expected: number[] = read(plain);
    read(hung).forEach((value: number, index: number): void =>
      assert.ok(Math.abs(value - expected[index]!) < 1e-6));
  });

  test("shows the target at the same place as a shifted lens or a view window", (): void => {
    const target: THREE.Vector3 = new THREE.Vector3(1, 0.5, 0);
    const shifted: THREE.PerspectiveCamera = source();
    shifted.filmOffset = 5;
    const window: THREE.PerspectiveCamera = source();
    window.setViewOffset(200, 100, 60, 10, 120, 80);
    for (const perspective of [shifted, window]) {
      const comparison: THREE.OrthographicCamera = new THREE.OrthographicCamera();
      updateSubjectComparisonCamera({ perspective, comparison, target, halfSeparation: 1, offset: new THREE.Vector3() });
      const seen: THREE.Vector3 = target.clone().project(perspective);
      const drawn: THREE.Vector3 = target.clone().project(comparison);
      assert.ok(Math.hypot(seen.x - drawn.x, seen.y - drawn.y) < 1e-12);
    }
  });

  test("refuses what has no frame, saying why", (): void => {
    const props = (change: (value: Props) => void): Props => {
      const value: Props = {
        perspective: source(), comparison: new THREE.OrthographicCamera(),
        target: new THREE.Vector3(), halfSeparation: 1, offset: new THREE.Vector3(),
      };
      change(value);
      return value;
    };
    const cases: readonly (readonly [RegExp, (value: Props) => void])[] = [
      [/hangs from a parent/u, ({ comparison }): void => void new THREE.Object3D().add(comparison)],
      [/half separation 0/u, (value): void => { value.halfSeparation = 0; }],
      [/sees nothing/u, ({ perspective }): void => { perspective.zoom = 0; }],
      [/sees nothing/u, ({ perspective }): void => { perspective.fov = 180; }],
      [/sees nothing/u, ({ perspective }): void => { perspective.far = perspective.near; }],
      [/sees nothing/u, ({ perspective }): void => { perspective.scale.set(1, 0, 1); }],
      [/does not lie before/u, ({ target }): void => { target.set(0, 0, 10); }],
      [/does not lie before/u, ({ target }): void => { target.set(0, 0, 11); }],
    ];
    for (const [message, change] of cases)
      assert.throws(() => updateSubjectComparisonCamera(props(change)), message);
  });

  test("refuses a frame whose projection is beyond the native chart limit", (): void => {
    const perspective: THREE.PerspectiveCamera = source();
    perspective.position.set(0, 0, 1e80);
    assert.throws(
      () =>
        updateSubjectComparisonCamera({
          perspective,
          comparison: new THREE.OrthographicCamera(),
          target: new THREE.Vector3(),
          halfSeparation: 1,
          offset: new THREE.Vector3(),
        }),
      /^Error: Comparison projection exceeds native chart limits$/,
    );
  });
});
