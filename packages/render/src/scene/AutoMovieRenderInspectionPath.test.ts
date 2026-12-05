import { AutoMovieRenderInspectionPath } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderInspectionPath", (): void => {
  test("names, identifies and lists a drawn object through the package entry", (): void => {
    const root: THREE.Scene = new THREE.Scene();
    const hero: THREE.Mesh = new THREE.Mesh();
    hero.name = "hero";
    root.add(hero);
    assert.equal(AutoMovieRenderInspectionPath.pathOf({ root, object: hero }), "hero");
    assert.equal(AutoMovieRenderInspectionPath.entityPathOf({ root, object: hero }), "hero");
    assert.deepEqual(AutoMovieRenderInspectionPath.list(root), [{ path: "hero", object: hero }]);
  });
});
