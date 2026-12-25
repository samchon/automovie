import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMaterialWear } from "@automovie/interface";
import * as THREE from "three";

import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { buildGeometry } from "../scene-assembly/buildGeometry";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import { evaluateSparseMorphNormal } from "../skeletal-pose/evaluateSparseMorphNormal";
import { evaluateSparseMorphPosition } from "../skeletal-pose/evaluateSparseMorphPosition";
import { applyWearShading } from "./applyWearShading";
import type { IApplyMaterialWearResult } from "./IApplyMaterialWearResult";

const layer: IAutoMovieMaterialWear.ILayer = { at: "convex", color: { r: 0.9, g: 0.8, b: 0.7, a: null, hex: null }, roughness: 0.9, width: 0.1, amount: 0.5 };

describe("applyWearShading", (): void => {
  test("packs a cube's twelve convex edges and one shared edge list per triangle", (): void => {
    const box: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    const { geometry, texture }: IApplyMaterialWearResult = applyWearShading(box, new THREE.MeshStandardMaterial(), { seed: 5, angle: 30, layers: [layer] });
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

  test("lays any layers over the surface in order, reading edges up to the widest layer on them", (): void => {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const wear: IAutoMovieMaterialWear = {
      seed: 5, angle: 30,
      layers: [
        { ...layer, at: "concave", width: 0.25 },
        { ...layer, at: "facing", width: 3, toward: { x: 0, y: 0, z: 2 } },
        { ...layer, at: "everywhere", width: 9 },
      ],
    };
    applyWearShading(new THREE.BoxGeometry(), material, wear);
    const shader: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material, THREE.ShaderLib.standard);
    assert.equal(material.userData.wear, wear);
    assert.deepEqual(readMaterialShaderPatches(material).map(({ key }) => key), ["automovie-wear:concave,facing,everywhere"]);
    assert.equal(material.customProgramCacheKey(), "automovie-wear%003aconcave%002cfacing%002ceverywhere");
    assert.deepEqual([shader.uniforms.uWearReach?.value, shader.uniforms.uWearSeed?.value], [0.25, 5]);
    assert.deepEqual([0, 1, 2].map((i) => shader.uniforms[`uWearWidth${i}`]?.value), [0.25, 3, 9]);
    assert.deepEqual([0, 1, 2].map((i) => shader.uniforms[`uWearToward${i}`]?.value?.toArray()), [undefined, [0, 0, 1], undefined]);
    const mixes: number[] = [0, 1, 2].map((i) => shader.fragmentShader.indexOf(`diffuseColor.rgb = mix( diffuseColor.rgb, uWearColor${i}, autoMovieWear${i} );`));
    assert.ok(mixes[0]! >= 0 && mixes[0]! < mixes[1]! && mixes[1]! < mixes[2]!);
    assert.match(shader.fragmentShader, /float autoMovieWear0 = smoothstep\( 1\.0 - uWearAmount0, 1\.0, 1\.0 - autoMovieWearEdge\.y/u);
  });

  test("breaks a layer up by its own noise, in a program of its own", (): void => {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    applyWearShading(new THREE.BoxGeometry(), material, {
      seed: 5, angle: 30,
      layers: [layer, { ...layer, at: "everywhere", noise: { layer: 7, octaves: 2, lacunarity: 3, gain: 0.25 } }],
    });
    const { fragmentShader }: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material, THREE.ShaderLib.standard);
    assert.ok(fragmentShader.includes("autoMovieProceduralFractal( uWearSeed, 1u, 4, 2e+0, 5e-1, vWearPoint / uWearWidth0 )"));
    assert.ok(fragmentShader.includes("autoMovieProceduralFractal( uWearSeed, 7u, 2, 3e+0, 2.5e-1, vWearPoint / uWearWidth1 )"));
    assert.deepEqual(readMaterialShaderPatches(material).map(({ key }) => key), ["automovie-wear:convex,everywhere(7u, 2, 3e+0, 2.5e-1)"]);
    assert.equal(material.customProgramCacheKey(), "automovie-wear%003aconvex%002ceverywhere%00287u%002c%00202%002c%00203e%002b0%002c%00202.5e-1%0029");
  });

  test("measures no edges for layers that do not lie on them", (): void => {
    const { geometry, texture }: IApplyMaterialWearResult = applyWearShading(
      new THREE.BoxGeometry(), new THREE.MeshStandardMaterial(), { seed: 5, angle: 30, layers: [{ ...layer, at: "facing" }] },
    );
    const list: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute("wearList");
    assert.deepEqual([list.count, list.array.some((value: number): boolean => value !== 0), texture.image.height], [36, false, 1]);
  });

  test("expands CSR sparse morph layouts onto non-indexed worn geometry with independent texture ownership", (): void => {
    const built = buildGeometry({
      type: "mesh",
      mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0],
        normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
        uvs: null,
        indices: [0, 1, 2, 0, 3, 1],
        skin: null,
        targets: [
          {
            name: "shift",
            indices: [0, 2],
            positions: [0, 0, 0.25, 0, 0.5, 0],
            normals: [0.25, 0, 0, 0, -0.25, 0],
          },
        ],
      },
    });
    assert.ok(built.success);
    const sourceGeo: THREE.BufferGeometry = built.value;
    const sourceLayout: ISparseMorphLayout = readSparseMorphLayout(sourceGeo)!;
    const mat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const worn: IApplyMaterialWearResult = applyWearShading(sourceGeo, mat, {
      seed: 3,
      angle: 30,
      layers: [layer],
    });
    const wornLayout: ISparseMorphLayout | undefined = readSparseMorphLayout(
      worn.geometry,
    );
    assert.ok(wornLayout !== undefined);
    assert.notStrictEqual(wornLayout, sourceLayout);
    assert.equal(wornLayout.vertexCount, 6);
    // Vertex 0 appears at corners 0 and 3; vertex 2 appears at corner 2.
    assert.equal(wornLayout.posEntryCount, 3);
    assert.equal(wornLayout.normEntryCount, 3);

    let wornDisposals: number = 0;
    const origWornDispose: () => void =
      wornLayout.posEntryTexture.dispose.bind(wornLayout.posEntryTexture);
    wornLayout.posEntryTexture.dispose = (): void => {
      ++wornDisposals;
      origWornDispose();
    };
    let sourceDisposals: number = 0;
    const origSourceDispose: () => void =
      sourceLayout.posEntryTexture.dispose.bind(sourceLayout.posEntryTexture);
    sourceLayout.posEntryTexture.dispose = (): void => {
      ++sourceDisposals;
      origSourceDispose();
    };

    try {
      // Disposing the intermediate indexed geometry leaves the worn layout intact.
      sourceGeo.dispose();
      assert.equal(sourceDisposals, 1);
      assert.equal(wornDisposals, 0);

      const posAttr = worn.geometry.getAttribute("position");
      const outPos: THREE.Vector3 = evaluateSparseMorphPosition(
        wornLayout,
        3,
        posAttr.getX(3),
        posAttr.getY(3),
        posAttr.getZ(3),
        [1],
        new THREE.Vector3(),
      );
      assert.ok(Math.abs(outPos.z - 0.25) < 1e-6);
      const outNorm: THREE.Vector3 = evaluateSparseMorphNormal(
        wornLayout,
        2,
        [1],
        new THREE.Vector3(0, 0, 1),
      ) as THREE.Vector3;
      assert.ok(Math.abs(outNorm.y + 0.25) < 1e-6);

      worn.geometry.dispose();
      assert.equal(wornDisposals, 1);
    } finally {
      sourceGeo.dispose();
      worn.geometry.dispose();
      worn.texture.dispose();
      mat.dispose();
    }
  });
});
