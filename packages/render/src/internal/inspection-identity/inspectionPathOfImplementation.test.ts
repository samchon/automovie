import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { inspectionPathOfImplementation } from "./inspectionPathOfImplementation";

function named(name: string, parent?: THREE.Object3D): THREE.Object3D {
  const object: THREE.Object3D = new THREE.Object3D();
  object.name = name;
  parent?.add(object);
  return object;
}

describe("inspectionPathOfImplementation", (): void => {
  test("joins the names below the root down to the object", (): void => {
    const root: THREE.Object3D = named("scene");
    const hero: THREE.Object3D = named("hero", root);
    const arm: THREE.Object3D = named("arm.L", named("torso", hero));
    assert.equal(inspectionPathOfImplementation(root, arm), "hero/torso/arm.L");
    assert.equal(inspectionPathOfImplementation(root, hero), "hero");
  });

  test("skips unnamed objects, so an unnamed mesh takes its nearest named ancestor's path", (): void => {
    const root: THREE.Object3D = named("scene");
    const mesh: THREE.Object3D = named("", named("", named("hero", root)));
    assert.equal(inspectionPathOfImplementation(root, mesh), "hero");
    assert.equal(inspectionPathOfImplementation(root, named("", root)), "");
  });

  test("gives the root the empty path and splits a name holding / into segments", (): void => {
    const root: THREE.Object3D = named("scene");
    assert.equal(inspectionPathOfImplementation(root, root), "");
    assert.equal(inspectionPathOfImplementation(root, named("a/b", root)), "a/b");
  });

  test("refuses an object outside the root", (): void => {
    const root: THREE.Object3D = named("scene");
    assert.throws(
      () => inspectionPathOfImplementation(root, named("stray", named("elsewhere"))),
      /Object "stray" is not beneath the inspected root "scene"/,
    );
  });
});
