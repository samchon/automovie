import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderSelectPlacedChecksCustody } from "../../scene/IAutoMovieRenderSelectPlacedChecksCustody";
import { holderOf } from "./holderOf";

function custody(
  prop: THREE.Object3D,
  holders: Record<string, THREE.Object3D>,
): IAutoMovieRenderSelectPlacedChecksCustody {
  return {
    key: "custody:prop",
    required: true,
    path: "custody/prop",
    prop,
    holders,
    schedule: [],
  };
}

describe("holderOf", (): void => {
  const scene: THREE.Group = new THREE.Group();
  const hand: THREE.Group = new THREE.Group();
  const wrist: THREE.Group = new THREE.Group();
  const prop: THREE.Object3D = new THREE.Object3D();
  scene.add(hand);
  hand.add(wrist);
  wrist.add(prop);

  test("names the nearest holder above the prop", (): void => {
    assert.equal(holderOf(scene, custody(prop, { hand })), "hand");
    assert.equal(holderOf(scene, custody(prop, { hand, wrist })), "wrist");
  });

  test("is null when the prop reaches the scene root through no holder", (): void => {
    assert.equal(holderOf(scene, custody(prop, {})), null);
  });

  test("is undefined when the prop is detached from the scene and every holder", (): void => {
    assert.equal(holderOf(scene, custody(new THREE.Object3D(), { hand })), undefined);
  });
});
