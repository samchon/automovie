import type { IAutoMovieCameraInspection } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { ICameraRayScene } from "./ICameraRayScene";
import { STOCK_CAMERA_THREE } from "./STOCK_CAMERA_THREE";
import { prepareCameraRayScene } from "./prepareCameraRayScene";
import { sampleCameraOcclusion } from "./sampleCameraOcclusion";

/** A camera five metres before the origin, with what a sample reads of the scene. */
function stage(target: THREE.Mesh, ...others: THREE.Object3D[]): {
  readonly cameraScene: ICameraRayScene;
  readonly sample: () => IAutoMovieCameraInspection.IWitnesses | undefined;
} {
  const scene: THREE.Scene = new THREE.Scene();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.z = 5;
  scene.add(target, ...others);
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  const cameraScene: ICameraRayScene = prepareCameraRayScene(scene, camera, STOCK_CAMERA_THREE);
  return {
    cameraScene,
    sample: (): IAutoMovieCameraInspection.IWitnesses | undefined =>
      sampleCameraOcclusion({
        scene,
        camera,
        target,
        bounds: new THREE.Box3().setFromObject(target),
        triangleBudget: Number.MAX_SAFE_INTEGER,
        worldCurrent: true,
        cameraScene,
      }),
  };
}

describe("sampleCameraOcclusion", (): void => {
  test("a ray tests only the triangle runs that it meets, for the hits of all triangles", (): void => {
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const target: THREE.Mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), material);
    const knot: THREE.Mesh = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.5, 0.2, 256, 32),
      material,
    );
    knot.position.set(0.3, -0.2, 2);
    knot.rotation.set(0.4, 0.7, -0.3);
    let reads: number = 0;
    for (const { geometry } of [target, knot]) {
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      const position: THREE.BufferAttribute = geometry.getAttribute("position") as THREE.BufferAttribute;
      position.array = new Proxy(position.array, {
        get: (array, key): unknown => {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(array, key, array);
        },
      });
    }

    const { sample } = stage(target, knot);
    const first: IAutoMovieCameraInspection.IWitnesses | undefined = sample();
    reads = 0;
    assert.deepEqual(sample(), first);
    // All of them would be nine coordinates of 28,480 triangles for nine rays.
    assert.ok(reads < (9 * 9 * 28_480) / 10, `${reads} coordinates were read`);

    // The same rays by Three alone, which tests every triangle.
    assert.ok(first !== undefined);
    const raycaster: THREE.Raycaster = new THREE.Raycaster(
      new THREE.Vector3(0, 0, 5),
      new THREE.Vector3(
        first.blocker!.x, first.blocker!.y, first.blocker!.z - 5,
      ).normalize(),
    );
    const hit: THREE.Intersection = raycaster.intersectObjects([target, knot])[0]!;
    assert.equal(hit.object, knot);
    assert.ok(hit.point.distanceTo(new THREE.Vector3().copy(first.blocker!)) < 1e-9);
  });

  test("a subject that rays cannot test is settled without a walk through the scene", (): void => {
    const target: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.ShaderMaterial(),
    );
    const scenery: THREE.Group = new THREE.Group();
    let visits: number = 0;
    Object.defineProperty(scenery, "visible", {
      get: (): boolean => {
        ++visits;
        return true;
      },
    });
    const { cameraScene, sample } = stage(target, scenery);
    visits = 0;
    assert.equal(sample(), undefined);
    assert.equal(visits, 0);
    assert.equal(cameraScene.candidates.length, 1);
    assert.equal(visits > 0, true);
  });
});
