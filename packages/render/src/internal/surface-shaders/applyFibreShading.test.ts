import type { IAutoMovieMaterial } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";

test("a material of fibres answers the lamps by their own lobes", (): void => {
  const input: IAutoMovieMaterial = {
    id: "strands", name: null, baseColor: { r: 0.2, g: 0.1, b: 0.05, a: 1, hex: null },
    opacity: 1, metallic: 0, roughness: 0.4, ior: 1.55, emissive: null, doubleSided: true,
    anisotropy: { strength: 0.5, rotationDeg: 90, texture: null },
    fibre: { absorption: { r: 0.1, g: 0.2, b: 0.4 }, spreadAlongDeg: 9, spreadAroundDeg: 12, tiltDeg: 2 },
    baseColorTexture: null,
  };
  const none = (): THREE.Texture => assert.fail("no image is asked for");
  const drawn: THREE.MeshPhysicalMaterial = buildRenderMaterial(input, none);
  const plain: THREE.MeshPhysicalMaterial = buildRenderMaterial({ ...input, fibre: undefined }, none);
  try {
    assert.notEqual(drawn.customProgramCacheKey(), plain.customProgramCacheKey());
    const { fragmentShader, uniforms }: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(drawn);
    // Each lamp is answered by the fibre alone, and the direction is taken before the lamps are.
    assert.equal(fragmentShader.match(/fibreScatter\( directLight\.direction/gu)?.length, 1);
    assert.ok(!fragmentShader.includes("reflectedLight.directSpecular += irradiance * specularBRDF"));
    assert.ok(fragmentShader.indexOf("fibreAxis = normalize( material.anisotropyT )") >= 0);
    assert.deepEqual(uniforms.fibreAbsorption!.value.toArray(), [0.1, 0.2, 0.4]);
    assert.ok(Math.abs(uniforms.fibreSpread!.value.x - Math.PI / 20) < 1e-12);
    assert.equal(uniforms.fibreIndex!.value, 1.55);
    assert.ok(!compileMaterialShaderSource(plain).fragmentShader.includes("fibreScatter"));
  } finally {
    drawn.dispose();
    plain.dispose();
  }
});
