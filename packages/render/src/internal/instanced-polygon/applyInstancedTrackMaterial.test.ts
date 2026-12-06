import * as THREE from "three";

import { compileMaterialShaderSource } from "../../../../../tooling/test-runner/src/support/render/compileMaterialShaderSource";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { applyInstancedTrackMaterial } from "./applyInstancedTrackMaterial";
import { INSTANCED_TRACK_PATCH_KEY } from "./INSTANCED_TRACK_PATCH_KEY";

describe("applyInstancedTrackMaterial", (): void => {
  test("injects texelFetch nlerp vertex code once per vertex and deduplicates repeated applications", (): void => {
    const texture: THREE.DataTexture = new THREE.DataTexture(
      new Float32Array(16),
      2,
      2,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const uniforms = {
      automovieTrackTexture: { value: texture },
      automovieTrackTime: { value: 0 },
      automovieTrackPageStart: { value: 0 },
      automovieTrackPageEnd: { value: 0 },
      automovieTrackSample: { value: 0 },
    };
    try {
      applyInstancedTrackMaterial(material, uniforms);
      assert.equal(readMaterialShaderPatches(material).length, 1);
      assert.equal(material.customProgramCacheKey(), INSTANCED_TRACK_PATCH_KEY);

      const compiled = compileMaterialShaderSource(material, THREE.ShaderLib.standard);
      assert.ok(compiled.vertexShader.includes("texelFetch(automovieTrackTexture"));
      assert.ok(compiled.vertexShader.includes("automovieQuatNlerp"));
      assert.equal(compiled.uniforms.automovieTrackTime, uniforms.automovieTrackTime);
      // One declaration + one call site (normal + position share the sampled rigid transform).
      assert.equal(
        (compiled.vertexShader.match(/automovieSampleTrackActor\(/gu) ?? []).length,
        2,
      );

      // Re-applying replaces the keyed patch instead of injecting twice.
      applyInstancedTrackMaterial(material, uniforms);
      assert.equal(readMaterialShaderPatches(material).length, 1);
      const recompiled = compileMaterialShaderSource(material, THREE.ShaderLib.standard);
      assert.equal(
        (recompiled.vertexShader.match(/automovieSampleTrackActor\(/gu) ?? []).length,
        2,
      );
    } finally {
      material.dispose();
      texture.dispose();
    }
  });
});
