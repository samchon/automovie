import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frontierOf } from "./frontierOf";

function named(name: string): THREE.Object3D {
  const object: THREE.Object3D = new THREE.Object3D();
  object.name = name;
  return object;
}

describe("frontierOf", (): void => {
  test("groups the nearest named descendants by name", (): void => {
    const anchor: THREE.Object3D = new THREE.Object3D();
    const first: THREE.Object3D = named("arm");
    const second: THREE.Object3D = named("arm");
    const leg: THREE.Object3D = named("leg");
    anchor.add(first, second, leg);
    const groups = frontierOf(anchor);
    assert.deepEqual([...groups.keys()], ["arm", "leg"]);
    assert.deepEqual(groups.get("arm"), [first, second]);
    assert.deepEqual(groups.get("leg"), [leg]);
  });

  test("looks through unnamed objects but stops at a named one", (): void => {
    const anchor: THREE.Object3D = new THREE.Object3D();
    const wrapper: THREE.Object3D = named("");
    const body: THREE.Object3D = named("body");
    const hidden: THREE.Object3D = named("hidden");
    anchor.add(wrapper);
    wrapper.add(body);
    body.add(hidden);
    const groups = frontierOf(anchor);
    assert.deepEqual([...groups.keys()], ["body"]);
    assert.deepEqual(groups.get("body"), [body]);
  });

  test("is empty for an object without named descendants", (): void => {
    assert.equal(frontierOf(new THREE.Object3D()).size, 0);
  });
});
