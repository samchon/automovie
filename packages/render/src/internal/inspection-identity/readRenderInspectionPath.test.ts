import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readRenderInspectionPath } from "./readRenderInspectionPath";

describe("readRenderInspectionPath", (): void => {
  function named(name: string, ...children: THREE.Object3D[]): THREE.Object3D {
    const object: THREE.Object3D = new THREE.Object3D();
    object.name = name;
    for (const child of children) object.add(child);
    return object;
  }

  test("joins the names below the root, skipping unnamed objects", (): void => {
    const arm: THREE.Object3D = named("arm");
    const wrapper: THREE.Object3D = named("", arm);
    const bare: THREE.Object3D = named("");
    const split: THREE.Object3D = named("rig/hand");
    const hero: THREE.Object3D = named("hero", wrapper, bare, split);
    const loose: THREE.Object3D = named("");
    const root: THREE.Object3D = named("stage", hero, loose);
    const cases: readonly (readonly [THREE.Object3D, string])[] = [
      [root, ""],
      [arm, "hero/arm"],
      // An unnamed object reads as its nearest named ancestor.
      [bare, "hero"],
      [loose, ""],
      // A name holding / reads as that many segments.
      [split, "hero/rig/hand"],
    ];
    for (const [object, path] of cases)
      assert.equal(readRenderInspectionPath({ root, object }), path, path);
  });

  test("refuses an object outside the root", (): void => {
    assert.throws(
      (): unknown => readRenderInspectionPath({ root: named("stage"), object: named("stray") }),
      /Object "stray" is not beneath the inspected root "stage"/u,
    );
  });
});
