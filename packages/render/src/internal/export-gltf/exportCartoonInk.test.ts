import { AutoMovieExport } from "@automovie/exchange";
import type { IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { test } from "vitest";

import { createModel } from "../test/engine/createModel";

test("reports material ink loss in glTF and GLB and retains the physical paint", async (): Promise<void> => {
  for (const format of ["gltf", "glb"] as const) {
    const model: IAutoMovieModel = createModel(null);
    const source = model.materials[0]!;
    source.ink = { depth: false, widthScale: 0.75 };
    const result = await AutoMovieExport.write(
      AutoMovieExport.model({ model, format, recipient: "Three r187" }),
    );
    assert.ok(result.success);
    assert.deepEqual(result.warnings?.map(({ kind, path, value }) => [kind, path, value]), [
      ["loss", JSON.stringify(["model", model.id, "part", model.parts[0]!.id, "ink"]), "material"],
    ]);
    if (format === "glb") {
      const gltf: GLTF = await new GLTFLoader().parseAsync(result.value.files[0]!.bytes.buffer, "");
      const mesh: THREE.Object3D | undefined = gltf.scene.getObjectByProperty("isMesh", true);
      assert.ok(mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshStandardMaterial);
      assert.deepEqual(mesh.material.color.toArray(), [source.baseColor.r, source.baseColor.g, source.baseColor.b]);
      assert.equal(mesh.material.roughness, source.roughness);
      assert.equal(mesh.material.metalness, source.metallic);
      mesh.material.dispose();
      mesh.geometry.dispose();
    }
  }
});
