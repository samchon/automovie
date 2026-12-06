import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { SCENE_MASK_KEY } from "./SCENE_MASK_KEY";
import { readSceneSemanticMask } from "./readSceneSemanticMask";

describe("readSceneSemanticMask", (): void => {
  test("reads the binding attached under the scene mask key", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const binding: object = {};
    scene.userData[SCENE_MASK_KEY] = binding;
    assert.equal(readSceneSemanticMask(scene), binding);
  });

  test("reads null for a scene without one", (): void => {
    assert.equal(readSceneSemanticMask(new THREE.Scene()), null);
  });
});
