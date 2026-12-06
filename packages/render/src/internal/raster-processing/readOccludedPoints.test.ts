import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readOccludedPoints } from "./readOccludedPoints";

interface IStage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  wall: THREE.Mesh;
}

/** A camera five metres up +Z looking at a two-metre wall on the origin, facing it. */
function stage(): IStage {
  const scene: THREE.Scene = new THREE.Scene();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  camera.position.set(0, 0, 5);
  const wall: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial());
  scene.add(camera, wall);
  scene.updateMatrixWorld(true);
  return { scene, camera, wall };
}

describe("readOccludedPoints", (): void => {
  test("marks a point occluded only when drawn geometry lies on the sight line before it", (): void => {
    const { scene, camera } = stage();
    // Behind the wall; in front of it; behind but beside it; past its edge at a slant.
    assert.deepEqual(
      readOccludedPoints(scene, camera, [
        { x: 0, y: 0, z: -1 },
        { x: 0, y: 0, z: 1 },
        { x: 3, y: 0, z: -1 },
        { x: 0.5, y: 0.5, z: -5 },
      ], 0.01),
      [true, false, false, true],
    );
  });

  test("does not let the surface a point lies on, within the tolerance, occlude it", (): void => {
    const { scene, camera } = stage();
    assert.deepEqual(readOccludedPoints(scene, camera, [{ x: 0, y: 0, z: -0.005 }], 0.01), [false]);
    assert.deepEqual(readOccludedPoints(scene, camera, [{ x: 0, y: 0, z: -0.02 }], 0.01), [true]);
  });

  test("never occludes a point within the tolerance of the eye", (): void => {
    const { scene, camera } = stage();
    assert.deepEqual(readOccludedPoints(scene, camera, [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 4.5 }], 0.5), [false, false]);
  });

  test("ignores geometry hidden by itself or by a hidden ancestor", (): void => {
    const hidden: IStage = stage();
    hidden.wall.visible = false;
    assert.deepEqual(readOccludedPoints(hidden.scene, hidden.camera, [{ x: 0, y: 0, z: -1 }], 0.01), [false]);
    const parented: IStage = stage();
    const group: THREE.Group = new THREE.Group();
    group.add(parented.wall);
    group.visible = false;
    parented.scene.add(group);
    parented.scene.updateMatrixWorld(true);
    assert.deepEqual(readOccludedPoints(parented.scene, parented.camera, [{ x: 0, y: 0, z: -1 }], 0.01), [false]);
  });
});
