import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { DEPTH_OFFSET_KEY } from "./DEPTH_OFFSET_KEY";
import { sortTransparentByDepth } from "./sortTransparentByDepth";

type ISort = (a: THREE.RenderItem, b: THREE.RenderItem) => number;

/** Draw order of objects at distances in metres, for a camera at the origin. */
function order(
  camera: THREE.Camera,
  objects: readonly { name: string; far: number; offset?: number; renderOrder?: number }[],
): string[] {
  let sort: ISort | null = null;
  let drawn: string[] = [];
  const renderer: Parameters<typeof sortTransparentByDepth>[0] = {
    setTransparentSort: (method: ISort | null): void => void (sort = method),
    render: (scene: THREE.Object3D, lens: THREE.Camera): void => {
      const items: THREE.RenderItem[] = scene.children.map((object): THREE.RenderItem => ({
        id: object.id, object, geometry: null, material: new THREE.Material(), materialVariant: 0,
        groupOrder: 0, renderOrder: object.renderOrder, group: null,
        // As three.js projects the centre of an object before it sorts.
        z: new THREE.Vector4(0, 0, object.position.z, 1).applyMatrix4(lens.projectionMatrix).z,
      }));
      drawn = items.sort(sort!).map(({ object }): string => object.name);
    },
  };
  sortTransparentByDepth(renderer);
  const scene: THREE.Scene = new THREE.Scene();
  for (const { name, far, offset, renderOrder } of objects) {
    const object: THREE.Object3D = new THREE.Object3D();
    object.name = name;
    object.position.z = -far;
    if (offset !== undefined) object.userData[DEPTH_OFFSET_KEY] = offset;
    if (renderOrder !== undefined) object.renderOrder = renderOrder;
    scene.add(object);
  }
  renderer.render(scene, camera);
  return drawn;
}

test("orders transparent objects from far to near with their offsets in metres", (): void => {
  const lens: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  const plan: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  for (const camera of [lens, plan]) {
    const near = { name: "near", far: 2 };
    const pane = { name: "pane", far: 5 };
    const back = { name: "back", far: 9 };
    assert.deepEqual(order(camera, [near, back, pane]), ["back", "pane", "near"]);
    // Two metres are not enough to pass the pane, three and a bit are.
    assert.deepEqual(order(camera, [{ ...near, offset: 2.9 }, pane]), ["pane", "near"]);
    assert.deepEqual(order(camera, [{ ...near, offset: 3.1 }, pane]), ["near", "pane"]);
    // Equal depths keep the order of the scene.
    assert.deepEqual(order(camera, [{ ...near, name: "first" }, near]), ["first", "near"]);
    // Marks keep their own orders before any depth.
    assert.deepEqual(order(camera, [{ ...back, name: "mark", renderOrder: 1 }, near]), ["near", "mark"]);
  }
});
