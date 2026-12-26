import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { SHADER_LINES } from "../shader-program/SHADER_LINES";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { SUBSURFACE_UNIFORMS } from "./SUBSURFACE_UNIFORMS";
import { applySubsurfaceShading } from "./applySubsurfaceShading";

describe("applySubsurfaceShading", (): void => {
  test("keeps a copy of the radii and shares the mode and the spread light", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    const radius = { r: 0.004, g: 0.002, b: 0.001 };
    applySubsurfaceShading(material, radius);
    radius.r = 9;
    assert.deepEqual(material.userData.subsurfaceRadius, { r: 0.004, g: 0.002, b: 0.001 });
    const shader: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material);
    assert.deepEqual(shader.uniforms.subsurfaceRadius.value.toArray(), [0.004, 0.002, 0.001]);
    assert.equal(shader.uniforms.subsurfaceMode, SUBSURFACE_UNIFORMS.subsurfaceMode);
    assert.equal(shader.uniforms.subsurfaceLight, SUBSURFACE_UNIFORMS.subsurfaceLight);
  });

  test("takes the colour before the lights and the spread light after them, once", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    applySubsurfaceShading(material, { r: 1, g: 1, b: 1 });
    applySubsurfaceShading(material, { r: 2, g: 2, b: 2 });
    const { fragmentShader, uniforms }: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material);
    assert.deepEqual(uniforms.subsurfaceRadius.value.toArray(), [2, 2, 2]);
    const order: number[] = [
      "vec3 subsurfaceColor = diffuseColor.rgb;",
      "#include <lights_physical_fragment>",
      SHADER_LINES.diffuseSum.text,
      "totalDiffuse = subsurfaceTexel.rgb * subsurfaceColor;",
      "gl_FragColor = vec4( totalDiffuse, 1.0 );",
    ].map((text: string): number => {
      assert.equal(fragmentShader.split(text).length, 2, text);
      return fragmentShader.indexOf(text);
    });
    assert.deepEqual(order, [...order].sort((a: number, b: number): number => a - b));
  });

  test("adds the light through thin parts to the diffuse sums, by the thickness it has", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({ thickness: 0.004 });
    applySubsurfaceShading(material, { r: 1, g: 1, b: 1 });
    assert.equal(material.shadowSide, THREE.FrontSide);
    const plain: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material);
    assert.equal(plain.uniforms.subsurfaceThickness.value, 0.004);
    assert.ok(!plain.fragmentShader.includes("#define USE_SUBSURFACE_THICKNESSMAP"));
    const place: number = plain.fragmentShader.indexOf("reflectedLight.directDiffuse += subsurfaceBehind");
    assert.ok(place > plain.fragmentShader.indexOf("#include <lights_fragment_maps>"));
    assert.ok(place < plain.fragmentShader.indexOf(SHADER_LINES.diffuseSum.text));

    material.thicknessMap = new THREE.Texture();
    material.thicknessMap.repeat.set(3, 1);
    applySubsurfaceShading(material, { r: 1, g: 1, b: 1 });
    const mapped: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material);
    assert.equal(mapped.uniforms.subsurfaceThicknessMap.value, material.thicknessMap);
    assert.equal(mapped.uniforms.subsurfaceThicknessTransform.value.elements[0], 3);
    assert.ok(mapped.fragmentShader.includes("#define USE_SUBSURFACE_THICKNESSMAP"));
    assert.ok(mapped.vertexShader.includes("vSubsurfaceThicknessUv ="));
  });

  test("measures thickness from VSM mean depth and falls back to declared thickness behind PCF", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({ thickness: 0.004 });
    applySubsurfaceShading(material, { r: 0.004, g: 0.002, b: 0.001 });
    const { fragmentShader }: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material);
    assert.ok(fragmentShader.includes("#elif defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_VSM )"));
    assert.ok(fragmentShader.includes("vec3 subsurfaceThroughVsm("));
    assert.ok(fragmentShader.includes("subsurfaceThroughVsm( spotShadowMap[ i ]"));
    assert.ok(fragmentShader.includes("subsurfaceThroughVsm( directionalShadowMap[ i ]"));
    // No shadow map type zeroes out transmission; PCF and VSM point maps fall back to declared thickness.
    assert.ok(!fragmentShader.includes("subsurfaceShare = vec3( 0.0 );"));
  });

  test("refuses a program that lost the diffuse sum", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    applySubsurfaceShading(material, { r: 1, g: 1, b: 1 });
    assert.throws((): void => {
      compileMaterialShaderSource(material, {
        vertexShader: "",
        fragmentShader: THREE.ShaderLib.physical.fragmentShader.replace(SHADER_LINES.diffuseSum.text, ""),
      });
    }, /0 times.*diffuseSum/u);
  });
});
