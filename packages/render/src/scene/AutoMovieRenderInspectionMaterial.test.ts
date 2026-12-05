import { AutoMovieRenderInspectionMaterial } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderInspectionMaterial", (): void => {
  test("paints a matched mesh and restores it through the package entry", (): void => {
    const own: THREE.Material = new THREE.MeshStandardMaterial();
    const hero: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), own);
    const restore: () => void = AutoMovieRenderInspectionMaterial.colorObjects({
      meshes: [{ path: "hero", mesh: hero }],
      shade: "beauty",
      color: [{ pattern: "hero", color: 0xff8800 }],
    });
    assert.ok(hero.material instanceof THREE.MeshBasicMaterial);
    restore();
    assert.equal(hero.material, own);
  });
});
