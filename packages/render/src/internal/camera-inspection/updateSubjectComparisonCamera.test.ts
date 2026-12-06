import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { updateSubjectComparisonCamera } from "./updateSubjectComparisonCamera";

type Props = Parameters<typeof updateSubjectComparisonCamera>[0];

const REFUSAL: RegExp = /^Error: Comparison requires a standalone unit camera chart$/;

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

  test("refuses a camera that is not a standalone unit chart", (): void => {
    const target: THREE.Vector3 = new THREE.Vector3();
    const cases: Record<string, () => Props> = {
      "a parented source": (): Props => {
        const perspective: THREE.PerspectiveCamera = source();
        new THREE.Object3D().add(perspective);
        return { perspective, comparison: new THREE.OrthographicCamera(), target, halfSeparation: 1, offset: new THREE.Vector3() };
      },
      "a parented comparison": (): Props => {
        const comparison: THREE.OrthographicCamera = new THREE.OrthographicCamera();
        new THREE.Object3D().add(comparison);
        return { perspective: source(), comparison, target, halfSeparation: 1, offset: new THREE.Vector3() };
      },
      "a scaled comparison": (): Props => {
        const comparison: THREE.OrthographicCamera = new THREE.OrthographicCamera();
        comparison.scale.set(1, 2, 1);
        return { perspective: source(), comparison, target, halfSeparation: 1, offset: new THREE.Vector3() };
      },
      "a scaled source": (): Props => {
        const perspective: THREE.PerspectiveCamera = source();
        perspective.scale.set(1, 1, 2);
        return { perspective, comparison: new THREE.OrthographicCamera(), target, halfSeparation: 1, offset: new THREE.Vector3() };
      },
      "a manual-matrix source": (): Props => {
        const perspective: THREE.PerspectiveCamera = source();
        perspective.matrixAutoUpdate = false;
        return { perspective, comparison: new THREE.OrthographicCamera(), target, halfSeparation: 1, offset: new THREE.Vector3() };
      },
      "a source whose zoom collapsed to zero": (): Props => {
        const perspective: THREE.PerspectiveCamera = source();
        perspective.zoom = 0;
        return { perspective, comparison: new THREE.OrthographicCamera(), target, halfSeparation: 1, offset: new THREE.Vector3() };
      },
      "a source with a film offset": (): Props => {
        const perspective: THREE.PerspectiveCamera = source();
        perspective.filmOffset = 1;
        return { perspective, comparison: new THREE.OrthographicCamera(), target, halfSeparation: 1, offset: new THREE.Vector3() };
      },
      "a source with a view window": (): Props => {
        const perspective: THREE.PerspectiveCamera = source();
        perspective.setViewOffset(100, 100, 0, 0, 50, 50);
        return { perspective, comparison: new THREE.OrthographicCamera(), target, halfSeparation: 1, offset: new THREE.Vector3() };
      },
      "a field of view of 180 degrees": (): Props => {
        const perspective: THREE.PerspectiveCamera = source();
        perspective.fov = 180;
        return { perspective, comparison: new THREE.OrthographicCamera(), target, halfSeparation: 1, offset: new THREE.Vector3() };
      },
      "a source standing on its target": (): Props => ({
        perspective: source(),
        comparison: new THREE.OrthographicCamera(),
        target: new THREE.Vector3(0, 0, 10),
        halfSeparation: 1,
        offset: new THREE.Vector3(),
      }),
      "a far plane at the near plane": (): Props => {
        const perspective: THREE.PerspectiveCamera = source();
        perspective.far = perspective.near;
        return { perspective, comparison: new THREE.OrthographicCamera(), target, halfSeparation: 1, offset: new THREE.Vector3() };
      },
      "a half separation of zero": (): Props => ({
        perspective: source(),
        comparison: new THREE.OrthographicCamera(),
        target,
        halfSeparation: 0,
        offset: new THREE.Vector3(),
      }),
    };
    for (const [name, make] of Object.entries(cases))
      assert.throws(() => updateSubjectComparisonCamera(make()), REFUSAL, name);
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
