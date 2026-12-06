import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AUTOMOVIE_SCENE_MEDIUM_KEY } from "./AUTOMOVIE_SCENE_MEDIUM_KEY";
import { readSceneMedium } from "./readSceneMedium";

describe("readSceneMedium", (): void => {
  test("reads the medium attached under the scene medium key", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const medium: object = {};
    scene.userData[AUTOMOVIE_SCENE_MEDIUM_KEY] = medium;
    assert.equal(readSceneMedium(scene), medium);
  });

  test("reads null for a scene without one", (): void => {
    assert.equal(readSceneMedium(new THREE.Scene()), null);
  });
});
