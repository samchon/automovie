import type { IAutoMovieTransform } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { objectTransform } from "./objectTransform";

describe("objectTransform", (): void => {
  test("snapshots translation, x/y/z/w rotation and scale as plain values", (): void => {
    const object: THREE.Object3D = new THREE.Object3D();
    object.position.set(1, 2, 3);
    object.quaternion.set(0, 0, Math.SQRT1_2, Math.SQRT1_2);
    object.scale.set(2, 1, 0.5);
    assert.deepEqual(objectTransform(object), {
      translation: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      scale: { x: 2, y: 1, z: 0.5 },
    });
  });

  test("copies every component, so later writes to the object leave the snapshot unchanged", (): void => {
    const object: THREE.Object3D = new THREE.Object3D();
    const snapshot: IAutoMovieTransform = objectTransform(object);
    object.position.set(9, 9, 9);
    object.quaternion.set(1, 0, 0, 0);
    object.scale.set(3, 3, 3);
    assert.deepEqual(snapshot, {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    assert.equal(snapshot.translation instanceof THREE.Vector3, false);
  });
});
