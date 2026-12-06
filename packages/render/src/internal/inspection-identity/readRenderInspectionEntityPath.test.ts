import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readRenderInspectionEntityPath } from "./readRenderInspectionEntityPath";

describe("readRenderInspectionEntityPath", (): void => {
  function named(name: string, ...children: THREE.Object3D[]): THREE.Object3D {
    const object: THREE.Object3D = new THREE.Object3D();
    object.name = name;
    for (const child of children) object.add(child);
    return object;
  }

  test("numbers same-named nodes of one named ancestor in depth-first order", (): void => {
    const first: THREE.Object3D = named("leg");
    // A twin behind an unnamed wrapper still shares the hero's frontier.
    const second: THREE.Object3D = named("leg");
    const arm: THREE.Object3D = named("arm");
    const hero: THREE.Object3D = named("hero", first, named("", second), arm);
    const root: THREE.Object3D = named("stage", hero);
    const cases: readonly (readonly [THREE.Object3D, string])[] = [
      [first, "hero/leg#0"],
      [second, "hero/leg#1"],
      [arm, "hero/arm"],
    ];
    for (const [object, path] of cases)
      assert.equal(readRenderInspectionEntityPath({ root, object }), path, path);
  });

  test("indexes unnamed nodes in their parent, from scene with no named ancestor", (): void => {
    const deep: THREE.Object3D = named("");
    const hero: THREE.Object3D = named("hero", named("arm"), named("", named(""), deep));
    const loose: THREE.Object3D = named("");
    const root: THREE.Object3D = named("stage", loose, hero);
    assert.equal(readRenderInspectionEntityPath({ root, object: root }), "scene");
    assert.equal(readRenderInspectionEntityPath({ root, object: loose }), "scene.children[0]");
    assert.equal(readRenderInspectionEntityPath({ root, object: deep }), "hero.children[1].children[1]");
  });

  test("scans each ancestor's frontier once across calls sharing a memo", (): void => {
    const first: THREE.Object3D = named("leg");
    const second: THREE.Object3D = named("leg");
    const hero: THREE.Object3D = named("hero", first, second);
    const root: THREE.Object3D = named("stage", hero);
    const frontiers: Map<THREE.Object3D, ReadonlyMap<string, readonly THREE.Object3D[]>> = new Map();
    readRenderInspectionEntityPath({ root, object: first, frontiers });
    assert.deepEqual([...frontiers.keys()], [root, hero]);
    const scanned = frontiers.get(hero);
    assert.equal(readRenderInspectionEntityPath({ root, object: second, frontiers }), "hero/leg#1");
    assert.equal(frontiers.size, 2);
    assert.equal(frontiers.get(hero), scanned);
  });

  test("refuses an object outside the root", (): void => {
    assert.throws(
      (): unknown => readRenderInspectionEntityPath({ root: named("stage"), object: named("stray") }),
      /Object "stray" is not beneath the inspected root "stage"/u,
    );
  });
});
