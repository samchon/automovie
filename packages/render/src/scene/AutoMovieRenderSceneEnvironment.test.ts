import * as THREE from "three";

import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderSceneEnvironment } from "../index";

test("applySceneFog installs exponential fog of a colour or clears it", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  AutoMovieRenderSceneEnvironment.applySceneFog(scene, {
    density: 0.1,
    color: { r: 0.25, g: 0.5, b: 0.75, a: null, hex: null },
  });
  assert.deepEqual(scene.fog?.color.toArray(), [0.25, 0.5, 0.75], "colour");
  AutoMovieRenderSceneEnvironment.applySceneFog(scene, null);
  assert.deepEqual(scene.fog, null, "null");
  AutoMovieRenderSceneEnvironment.applySceneFog(scene, {
    density: 0.1,
    color: { r: 0, g: 0, b: 0, a: null, hex: null },
  });
  AutoMovieRenderSceneEnvironment.applySceneFog(scene, undefined);
  assert.deepEqual(scene.fog, null, "undefined");
});
