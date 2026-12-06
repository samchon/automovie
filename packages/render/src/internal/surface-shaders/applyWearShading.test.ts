import type { IAutoMovieMaterialWear } from "@automovie/interface";
import * as THREE from "three";

import { compileMaterialShaderSource } from "../../../../../tooling/test-runner/src/support/render/compileMaterialShaderSource";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applyWearShading } from "./applyWearShading";
import type { IApplyMaterialWearResult } from "./IApplyMaterialWearResult";

const layer: IAutoMovieMaterialWear.ILayer = { color: { r: 0.9, g: 0.8, b: 0.7, a: null, hex: null }, roughness: 0.9, width: 0.1, amount: 0.5 };

describe("applyWearShading", (): void => {
  test("packs a cube's twelve convex edges and one shared edge list per triangle", (): void => {
    const box: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    const { geometry, texture }: IApplyMaterialWearResult = applyWearShading(box, new THREE.MeshStandardMaterial(), { seed: 5, edge: layer });
    // The input stays indexed and unlisted; the worn copy is flat, one vertex per corner.
    assert.deepEqual([box.index?.count, box.getAttribute("wearList")], [36, undefined]);
    assert.equal(geometry.index, null);
    assert.equal(geometry.getAttribute("position").count, 36);
    const data: THREE.TypedArray | null = texture.image.data;
    assert.ok(data instanceof Float32Array);
    const list: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute("wearList");
    let edges: number = 0;
    while (data[8 * edges + 3] === 1) ++edges;
    assert.equal(edges, 12);
    for (let corner: number = 0; corner < 36; ++corner) {
      const first: number = corner - (corner % 3);
      assert.deepEqual([list.getX(corner), list.getY(corner)], [list.getX(first), list.getY(first)]);
      const offset: number = list.getX(corner);
      assert.ok(offset >= 2 * edges);
      for (let k: number = 0; k < list.getY(corner); ++k) {
        const edge: number = data[4 * (offset + k)];
        assert.ok(Number.isInteger(edge) && edge >= 0 && edge < edges);
      }
    }
    assert.deepEqual(
      [texture.image.width, texture.type, texture.minFilter, texture.magFilter, texture.generateMipmaps],
      [1024, THREE.FloatType, THREE.NearestFilter, THREE.NearestFilter, false],
    );
  });

  test("compiles only the declared layers, reading distances up to the wider layer's width", (): void => {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const wear: IAutoMovieMaterialWear = { seed: 5, grime: { ...layer, width: 0.25 } };
    applyWearShading(new THREE.BoxGeometry(), material, wear);
    const shader: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material, THREE.ShaderLib.standard);
    assert.equal(material.userData.wear, wear);
    assert.equal(material.customProgramCacheKey(), "automovie-wear-g");
    assert.deepEqual([shader.uniforms.uWearReach?.value, shader.uniforms.uWearSeed?.value], [0.25, 5]);
    assert.deepEqual([shader.uniforms.uWearGrimeWidth?.value, shader.uniforms.uWearEdgeWidth], [0.25, undefined]);
    assert.ok(shader.fragmentShader.includes("diffuseColor.rgb = mix( diffuseColor.rgb, uWearGrimeColor, autoMovieWear.y );"));
    assert.equal(shader.fragmentShader.includes("uWearEdgeColor"), false);
    assert.ok(shader.fragmentShader.includes("return vec2( 0.0, smoothstep("));
  });
});
