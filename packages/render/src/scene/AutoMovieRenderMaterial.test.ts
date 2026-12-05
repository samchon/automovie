import { AutoMovieRenderMaterial } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderMaterial", (): void => {
  test("applies patches, practical surfaces and the default material through the package entry", (): void => {
    const edits: string[] = [];
    AutoMovieRenderMaterial.applyShaderPatches([{ apply: (shader: string[]): void => void shader.push("patched") }], edits);
    assert.deepEqual(edits, ["patched"]);
    const lit: THREE.Material = new THREE.MeshBasicMaterial();
    const panel: THREE.Mesh = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial());
    AutoMovieRenderMaterial.applyPracticalSurfaceMaterials(
      {
        id: "shot",
        name: null,
        scene: "set",
        camera: "fixed",
        cameraMotion: null,
        duration: 1,
        performances: [],
        objectMotions: [],
        practicalSurfaces: [{ node: "display", part: "panel", keys: [{ time: 0, material: "lit" }] }],
      },
      0,
      () => ({ object: new THREE.Group(), bones: new Map(), parts: new Map([["panel", panel]]) }),
      () => lit,
    );
    assert.equal(panel.material, lit);
    assert.ok(AutoMovieRenderMaterial.createDefault() instanceof THREE.MeshStandardMaterial);
  });
});
