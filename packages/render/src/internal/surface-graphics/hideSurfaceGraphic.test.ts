import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hideSurfaceGraphic } from "./hideSurfaceGraphic";
import { SURFACE_GRAPHIC_KEY } from "./SURFACE_GRAPHIC_KEY";

function root(visible: boolean): THREE.Group {
  const group: THREE.Group = new THREE.Group();
  group.userData[SURFACE_GRAPHIC_KEY] = true;
  group.visible = visible;
  return group;
}

describe("hideSurfaceGraphic", (): void => {
  test("hides the visible graphic roots and restores exactly those", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const shown: THREE.Group = root(true);
    const held: THREE.Group = root(false);
    const nested: THREE.Group = root(true);
    const prop: THREE.Group = new THREE.Group();
    prop.add(nested);
    scene.add(shown, held, prop);
    const restore: () => void = hideSurfaceGraphic(scene);
    assert.deepEqual([shown.visible, held.visible, nested.visible, prop.visible], [false, false, false, true]);
    restore();
    // A root already hidden for its own reason stays hidden.
    assert.deepEqual([shown.visible, held.visible, nested.visible, prop.visible], [true, false, true, true]);
  });
});
