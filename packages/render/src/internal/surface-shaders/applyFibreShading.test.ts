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
    fibre: { spreadAlongDeg: 9, tiltDeg: 2 },
    baseColorTexture: null,
  };
  const none = (): THREE.Texture => assert.fail("no image is asked for");
  const drawn: THREE.MeshPhysicalMaterial = buildRenderMaterial(input, none);
  const plain: THREE.MeshPhysicalMaterial = buildRenderMaterial({ ...input, fibre: undefined }, none);
  try {
    assert.notEqual(drawn.customProgramCacheKey(), plain.customProgramCacheKey());
    const { fragmentShader, uniforms }: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(drawn);
    // Each lamp is answered by the fibre alone, and the direction is taken before the lamps are.
    assert.equal(fragmentShader.match(/fibreScatter\( material\.diffuseColor/gu)?.length, 1);
    assert.ok(!fragmentShader.includes("reflectedLight.directSpecular += irradiance * specularBRDF"));
    assert.ok(fragmentShader.indexOf("fibreAxis = normalize( material.anisotropyT )") >= 0);
    // The answer holds the diffuse light too, so the surface adds none of its own.
    assert.ok(/fibreScatter\( material\.diffuseColor[^;]*;\s*irradiance = vec3\( 0\.0 \);/u.test(fragmentShader));
    // At one deviation from its middle the lobe has fallen to exp(-1/2).
    const width: number = uniforms.fibreWidth!.value;
    assert.ok(Math.abs(2 ** -((Math.PI / 20 / width) ** 2) - Math.exp(-0.5)) < 1e-12);
    assert.ok(uniforms.fibreGloss!.value > 0 && uniforms.fibreGloss!.value < 1);
    assert.ok(Math.abs(uniforms.fibreTilt!.value - Math.PI / 90) < 1e-12);
    // Only a blended layer that looks away fades.
    assert.equal(uniforms.fibreFar!.value, 1);
    assert.ok(!compileMaterialShaderSource(plain).fragmentShader.includes("fibreScatter"));
  } finally {
    drawn.dispose();
    plain.dispose();
  }
});
