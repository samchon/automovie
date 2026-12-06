import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { suspendFog } from "./suspendFog";

test("takes the fog off and puts the same fog back", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const fog: THREE.Fog = new THREE.Fog(0x8899aa, 1, 50);
  scene.fog = fog;
  const restore: () => void = suspendFog(scene);
  assert.equal(scene.fog, null);
  restore();
  assert.equal(scene.fog, fog);
});

test("restores a scene without fog to no fog", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const restore: () => void = suspendFog(scene);
  restore();
  assert.equal(scene.fog, null);
});
