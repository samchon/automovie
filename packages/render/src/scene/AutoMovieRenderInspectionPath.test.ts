import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderInspectionPath } from "../index";

describe("AutoMovieRenderInspectionPath", (): void => {
  test("AutoMovieRenderInspectionPath.entityPathOf names an object by its named ancestors", (): void => {
    function named(name: string): THREE.Object3D {
      const object: THREE.Object3D = new THREE.Object3D();
      object.name = name;
      return object;
    }
    const root: THREE.Group = new THREE.Group();
    const hero: THREE.Object3D = named("hero");
    const arm: THREE.Object3D = named("arm");
    const legA: THREE.Object3D = named("leg");
    const legB: THREE.Object3D = named("leg");
    const bare: THREE.Object3D = new THREE.Object3D();
    root.add(hero);
    hero.add(arm, legA, legB, bare);
    assert.deepEqual(
      AutoMovieRenderInspectionPath.entityPathOf({ root, object: arm }),
      "hero/arm",
      "nested",
    );
    assert.deepEqual(
      AutoMovieRenderInspectionPath.entityPathOf({ root, object: root }),
      "scene",
      "root",
    );
    assert.deepEqual(
      AutoMovieRenderInspectionPath.entityPathOf({ root, object: legA }),
      "hero/leg#0",
      "first twin",
    );
    assert.deepEqual(
      AutoMovieRenderInspectionPath.entityPathOf({ root, object: legB }),
      "hero/leg#1",
      "second twin",
    );
    assert.deepEqual(
      AutoMovieRenderInspectionPath.entityPathOf({ root, object: bare }),
      "hero.children[3]",
      "unnamed",
    );
    assert.throws(
      (): void => {
      AutoMovieRenderInspectionPath.entityPathOf({
        root,
        object: named("stray"),
      });
    },
      (): boolean => true,
      "outside",
    );
  });

  test("AutoMovieRenderInspectionPath.pathOf joins the names from a root to an object", (): void => {
    const root: THREE.Group = new THREE.Group();
    const hero: THREE.Mesh = new THREE.Mesh();
    hero.name = "hero";
    const group: THREE.Group = new THREE.Group();
    const arm: THREE.Mesh = new THREE.Mesh();
    arm.name = "arm";
    const wire: THREE.Line = new THREE.Line();
    wire.name = "wire";
    const dots: THREE.Points = new THREE.Points();
    dots.name = "dots";
    const sprite: THREE.Sprite = new THREE.Sprite();
    sprite.name = "sprite";
    root.add(hero, dots, sprite);
    hero.add(group);
    group.add(arm, wire);

    assert.deepEqual(
      AutoMovieRenderInspectionPath.pathOf({ root, object: arm }),
      "hero/arm",
      "nested",
    );
    assert.deepEqual(
      AutoMovieRenderInspectionPath.pathOf({ root, object: root }),
      "",
      "root",
    );
    assert.throws(
      (): void => {
      AutoMovieRenderInspectionPath.pathOf({ root, object: new THREE.Object3D() });
    },
      (): boolean => true,
      "outside",
    );
    assert.deepEqual(
      AutoMovieRenderInspectionPath.list(root).map(
        (entry: { path: string }): string => entry.path,
      ),
      ["hero", "hero/arm", "hero/wire", "dots", "sprite"],
      "listed",
    );
  });
});
