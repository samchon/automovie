import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { suspendEnvironment } from "./suspendEnvironment";

test("removes image lighting and paints a black background while suspended", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const environment: THREE.Texture = new THREE.Texture();
  const background: THREE.Color = new THREE.Color(0x336699);
  scene.environment = environment;
  scene.background = background;
  const restore: () => void = suspendEnvironment(scene);
  assert.equal(scene.environment, null);
  assert.ok(scene.background instanceof THREE.Color);
  assert.equal(scene.background.getHex(), 0x000000);
  restore();
  assert.equal(scene.environment, environment);
  assert.equal(scene.background, background);
});

test("restores an empty background as empty", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const restore: () => void = suspendEnvironment(scene);
  restore();
  assert.equal(scene.environment, null);
  assert.equal(scene.background, null);
});
