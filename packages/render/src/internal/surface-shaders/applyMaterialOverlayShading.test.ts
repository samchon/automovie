import * as THREE from "three";

import { compileMaterialShaderSource } from "../../../../../tooling/test-runner/src/support/render/compileMaterialShaderSource";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import type { IAutoMovieRenderMaterialOverlayShading } from "../../scene/IAutoMovieRenderMaterialOverlayShading";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applyMaterialOverlayShading } from "./applyMaterialOverlayShading";
import { getOverlayFlatNormal } from "./getOverlayFlatNormal";

function overlay(blend: "multiply" | "replace", normal: THREE.Texture | null, roughness: number | null): IAutoMovieRenderMaterialOverlayShading {
  return { color: new THREE.Texture(), blend, colorFactor: { r: 0.5, g: 0.25, b: 1 }, roughness, normal, normalScale: 2, strength: 0.75 };
}

describe("applyMaterialOverlayShading", (): void => {
  test("binds each overlay's inputs, capturing the UV transforms as of the call", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    const tint: IAutoMovieRenderMaterialOverlayShading = overlay("multiply", new THREE.Texture(), null);
    tint.color.repeat.set(2, 4);
    const paint: IAutoMovieRenderMaterialOverlayShading = overlay("replace", null, 0.3);
    applyMaterialOverlayShading(material, [tint, paint]);
    tint.color.repeat.set(8, 8);
    tint.color.updateMatrix();
    const shader: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material);
    const u: Record<string, THREE.IUniform> = shader.uniforms;
    const transform: THREE.Matrix3 = u.overlayColorTransform0?.value;
    // Column-major scale by repeat; adding zero folds the -0 of an unrotated sine term.
    assert.deepEqual(
      transform.elements.map((value: number): number => value + 0),
      [2, 0, 0, 0, 4, 0, 0, 0, 1],
    );
    assert.deepEqual([u.overlayColorMap0?.value, u.overlayStrength0?.value, u.overlayNormalScale0?.value], [tint.color, 0.75, 2]);
    assert.deepEqual(u.overlayColorFactor1?.value.toArray(), [0.5, 0.25, 1]);
    assert.deepEqual([u.overlayRoughness1?.value, u.overlayRoughness0, u.overlayNormalMap1], [0.3, undefined, undefined]);
    assert.deepEqual(
      readMaterialShaderPatches(material).map((patch: { key: string }): string => patch.key),
      ["automovie-overlays-mn.rr"],
    );
    assert.equal(material.userData.overlays.length, 2);
  });

  test("lends the flat normal to a material without one when an overlay brings a normal", (): void => {
    const bare: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    applyMaterialOverlayShading(bare, [overlay("multiply", new THREE.Texture(), null)]);
    assert.equal(bare.normalMap, getOverlayFlatNormal());
    const mapped: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({ normalMap: new THREE.Texture() });
    const own: THREE.Texture | null = mapped.normalMap;
    applyMaterialOverlayShading(mapped, [overlay("multiply", new THREE.Texture(), null)]);
    assert.equal(mapped.normalMap, own);
    const colourOnly: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    applyMaterialOverlayShading(colourOnly, [overlay("replace", null, null)]);
    assert.equal(colourOnly.normalMap, null);
  });

  test("registers nothing for no overlays", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    applyMaterialOverlayShading(material, []);
    assert.deepEqual([readMaterialShaderPatches(material), material.userData.overlays], [[], undefined]);
  });
});
