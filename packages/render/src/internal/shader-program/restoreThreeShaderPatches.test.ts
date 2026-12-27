import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { installMediumFog } from "../environment-lighting/installMediumFog";
import { installPanelShadows } from "../environment-lighting/installPanelShadows";
import { installSoftShadows } from "../environment-lighting/installSoftShadows";
import { installSunShadowParts } from "../environment-lighting/installSunShadowParts";
import { installLightPatterns } from "../light-kinds/installLightPatterns";
import { THREE_SHADER_PATCHES } from "./THREE_SHADER_PATCHES";
import { patchThreeShaderChunks } from "./patchThreeShaderChunks";
import { restoreThreeShaderPatches } from "./restoreThreeShaderPatches";

describe("restoreThreeShaderPatches", (): void => {
  test("restores all patched Three.js ShaderChunks and ShaderLib uniforms and permits clean re-installation", (): void => {
    // Ensure a clean starting baseline if an earlier test installed any patch.
    restoreThreeShaderPatches();

    const chunkNames: readonly (keyof typeof THREE.ShaderChunk)[] = [
      "lights_fragment_begin",
      "fog_pars_vertex",
      "fog_pars_fragment",
      "fog_vertex",
      "fog_fragment",
      "shadowmap_pars_fragment",
      "shadowmask_pars_fragment",
      "lights_pars_begin",
    ];
    const originalChunks: ReadonlyMap<keyof typeof THREE.ShaderChunk, string> =
      new Map(
        chunkNames.map((name): [keyof typeof THREE.ShaderChunk, string] => [
          name,
          THREE.ShaderChunk[name],
        ]),
      );
    const hadSampleUniform: boolean =
      "automovieFilmSample" in THREE.ShaderLib.physical.uniforms;
    const hadLightMaps: boolean =
      "automovieLightMaps" in THREE.ShaderLib.physical.uniforms;

    try {
      installSunShadowParts();
      installSoftShadows();
      installPanelShadows();
      installMediumFog();
      installLightPatterns();

      assert.ok(THREE_SHADER_PATCHES.chunks.size >= chunkNames.length);
      assert.ok(THREE.ShaderChunk.lights_fragment_begin.includes("panelOpen"));
      assert.ok(THREE.ShaderChunk.fog_fragment.includes("vFogView"));
      assert.ok(THREE.ShaderChunk.shadowmap_pars_fragment.includes("softView"));
      assert.ok(THREE.ShaderChunk.lights_pars_begin.includes("lightPattern"));
      assert.equal("automovieFilmSample" in THREE.ShaderLib.physical.uniforms, true);
      assert.equal("automovieLightMaps" in THREE.ShaderLib.physical.uniforms, true);

      restoreThreeShaderPatches();
      assert.equal(THREE_SHADER_PATCHES.chunks.size, 0);
      assert.equal(THREE_SHADER_PATCHES.uniforms.size, 0);
      for (const [name, original] of originalChunks)
        assert.equal(THREE.ShaderChunk[name], original, name);
      assert.equal(
        "automovieFilmSample" in THREE.ShaderLib.physical.uniforms,
        hadSampleUniform,
      );
      assert.equal(
        "automovieLightMaps" in THREE.ShaderLib.physical.uniforms,
        hadLightMaps,
      );

      // Idempotent second restore is a no-op.
      restoreThreeShaderPatches();
      for (const [name, original] of originalChunks)
        assert.equal(THREE.ShaderChunk[name], original, name);

      // Clean re-installation after restore succeeds identically.
      installSunShadowParts();
      installSoftShadows();
      installPanelShadows();
      installMediumFog();
      installLightPatterns();
      assert.ok(THREE.ShaderChunk.lights_fragment_begin.includes("panelOpen"));
      assert.ok(THREE.ShaderChunk.fog_fragment.includes("vFogView"));
      assert.ok(THREE.ShaderChunk.shadowmap_pars_fragment.includes("softView"));
      assert.ok(THREE.ShaderChunk.lights_pars_begin.includes("lightPattern"));
    } finally {
      restoreThreeShaderPatches();
    }
  });

  test("rolls back partial edits if an edit throws mid-patch", (): void => {
    restoreThreeShaderPatches();
    const originalFog: string = THREE.ShaderChunk.fog_fragment;
    const throwingTable: Record<string, THREE.IUniform> = {};
    Object.defineProperty(throwingTable, "badUniform", {
      configurable: true,
      enumerable: true,
      get: (): THREE.IUniform => ({ value: 0 }),
      set: (): void => {
        throw new Error("simulated uniform write failure");
      },
    });
    const okTable: Record<string, THREE.IUniform> = {};
    try {
      assert.throws(
        (): void =>
          patchThreeShaderChunks(
            [["fog_fragment", `${originalFog}\n// patched`]],
            [
              [okTable, "goodUniform", { value: 1 }],
              [throwingTable, "badUniform", { value: 2 }],
            ],
          ),
        /simulated uniform write failure/,
      );
      assert.equal(THREE.ShaderChunk.fog_fragment, originalFog);
      assert.equal("goodUniform" in okTable, false);
      assert.equal(THREE_SHADER_PATCHES.chunks.size, 0);
      assert.equal(THREE_SHADER_PATCHES.uniforms.size, 0);
    } finally {
      restoreThreeShaderPatches();
    }
  });
});
