import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { occluded } from "./occluded";

describe("occluded", (): void => {
  /** A palm facing the lens with a forearm crossing in front of its lower half. */
  function stage(): { scene: THREE.Scene; camera: THREE.PerspectiveCamera; forearm: THREE.Mesh } {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 10);
    camera.position.set(0, 1.5, 3);
    camera.lookAt(0, 1.5, 0);
    camera.updateMatrixWorld(true);
    const scene: THREE.Scene = new THREE.Scene();
    const palm: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.1), new THREE.MeshBasicMaterial());
    palm.position.set(0, 1.5, 0);
    const forearm: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.06), new THREE.MeshBasicMaterial());
    forearm.position.set(0, 1.45, 0.4);
    scene.add(palm, forearm);
    scene.updateMatrixWorld(true);
    return { scene, camera, forearm };
  }

  // Each pad lies on the palm's front face, 0.05 m toward the lens.
  const pads = [
    { x: 0, y: 1.55, z: 0.05 },
    { x: 0, y: 1.45, z: 0.05 },
  ];

  test("hides only the point a nearer surface covers, not one on its own surface", (): void => {
    const { scene, camera } = stage();
    assert.deepEqual(occluded(scene, camera, pads), [false, true]);
  });

  test("ignores hidden geometry", (): void => {
    const { scene, camera, forearm } = stage();
    forearm.visible = false;
    assert.deepEqual(occluded(scene, camera, pads), [false, false]);
  });

  test("counts a surface beyond the tolerance as the point's own when the tolerance grows", (): void => {
    const { scene, camera } = stage();
    // The forearm's front face is 0.38 m nearer than the lower pad.
    assert.deepEqual(occluded(scene, camera, pads, 0.5), [false, false]);
  });
});
