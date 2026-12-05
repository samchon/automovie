import { AutoMovieRenderSceneEnvironment } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderSceneEnvironment", (): void => {
  test("installs and clears scene fog through the package entry", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    AutoMovieRenderSceneEnvironment.applySceneFog(scene, {
      density: 0.125,
      color: { r: 0.25, g: 0.5, b: 0.75, a: null, hex: null },
    });
    assert.ok(scene.fog instanceof THREE.FogExp2);
    assert.equal(scene.fog.density, 0.125);
    AutoMovieRenderSceneEnvironment.applySceneFog(scene, null);
    assert.equal(scene.fog, null);
  });
});
