import { AutoMovieRenderImportedModel } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderImportedModel", (): void => {
  test("maps an imported rig node onto its humanoid slot through the package entry", (): void => {
    const root: THREE.Group = new THREE.Group();
    const hips: THREE.Object3D = new THREE.Object3D();
    hips.name = "mixamorig:Hips";
    root.add(hips);
    const bones = AutoMovieRenderImportedModel.mapHumanoidBones({ object: root, slots: ["hips"] });
    assert.deepEqual([...bones.entries()], [["hips", hips]]);
  });
});
