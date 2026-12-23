import type {
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieWind,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderLeavesObject } from "../../scene/mesh/IAutoMovieRenderLeavesObject";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { bindShadowMask } from "../environment-lighting/bindShadowMask";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { prepareGuideSlots } from "../render-modes/prepareGuideSlots";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { LEAF_FLUTTER_POSITION } from "./LEAF_FLUTTER_POSITION";

test("a turned leaf card keeps its cutout in colour, shadow and guide passes", (): void => {
  // Two texels straddle the half-coverage edge, as the hair card's test draws.
  const map: THREE.DataTexture = new THREE.DataTexture(
    Uint8Array.of(255, 255, 255, 127, 255, 255, 255, 128), 2, 1,
  );
  const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(
    cards(),
    (): THREE.DataTexture => map,
  );
  const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
  const mesh: THREE.Mesh = instance.model.parts.get("leaves") as THREE.Mesh;
  const shared: THREE.Material = mesh.material as THREE.Material;
  const created: THREE.Material[] = [];
  let leaves: IAutoMovieRenderLeavesObject | null = null;
  try {
    mesh.castShadow = true;
    bindShadowMask(mesh);
    leaves = instance.leaves(GUSTY);
    leaves.apply(1.25);

    const colour: THREE.MeshPhysicalMaterial = mesh.material as THREE.MeshPhysicalMaterial;
    assert.notEqual(colour, shared);
    assert.equal(colour.map, map);
    assert.equal(colour.alphaTest, 0.5);
    assert.equal(colour.transparent, false);
    assert.equal(colour.side, THREE.DoubleSide);
    assert.deepEqual(
      readMaterialShaderPatches(colour).map(({ key }) => key),
      ["automovie-leaf-flutter"],
    );

    const renderer: THREE.WebGLRenderer = {
      state: { useProgram: (): boolean => true },
    } as unknown as THREE.WebGLRenderer;
    const camera: THREE.Camera = new THREE.Camera();
    for (const [shadow, base] of [
      [mesh.customDepthMaterial as THREE.MeshDepthMaterial, THREE.ShaderLib.depth],
      [mesh.customDistanceMaterial as THREE.MeshDistanceMaterial, THREE.ShaderLib.distance],
    ] as const) {
      // WebGLShadowMap copies these onto a custom projection before the callback.
      shadow.map = colour.map;
      shadow.alphaTest = colour.alphaTest;
      mesh.onBeforeShadow(
        renderer, new THREE.Scene(), camera, camera, mesh.geometry, shadow, new THREE.Group(),
      );
      assert.equal(shadow.map, map);
      assert.equal(shadow.alphaTest, 0.5);
      assert.match(shadow.customProgramCacheKey(), /automovie-leaf-flutter.*::shadow-mask$/u);
      const shader: THREE.WebGLProgramParametersWithUniforms = {
        vertexShader: base.vertexShader,
        fragmentShader: base.fragmentShader,
        uniforms: {},
      } as unknown as THREE.WebGLProgramParametersWithUniforms;
      shadow.onBeforeCompile(shader, renderer);
      assert.ok(shader.vertexShader.includes(LEAF_FLUTTER_POSITION));
      assert.ok(shader.fragmentShader.includes("#include <color_pars_fragment>"));
      // A cut card is solid where it is drawn.
      assert.equal(shader.uniforms.automovieShadowPassing?.value, -1);
    }

    const slot = prepareGuideSlots(created, (): THREE.Material => new THREE.MeshBasicMaterial());
    const guide: THREE.MeshBasicMaterial = slot(mesh, 0x123456) as THREE.MeshBasicMaterial;
    assert.equal(guide.map, map);
    assert.equal(guide.alphaTest, 0.5);
    assert.equal(guide.side, THREE.DoubleSide);
    assert.deepEqual(
      readMaterialShaderPatches(guide).map(({ key }) => key).sort(),
      ["automovie-leaf-flutter", "automovie-palette-mask"],
    );

    leaves.dispose();
    leaves = null;
    assert.equal(mesh.material, shared);
    assert.equal(mesh.customDepthMaterial, undefined);
  } finally {
    leaves?.dispose();
    for (const material of created) material.dispose();
    instance.dispose();
    prepared.dispose();
    map.dispose();
  }
});

const GUSTY: IAutoMovieWind = {
  mean: { x: 4, y: 0, z: 3 },
  gusts: { intensity: 0.3, length: 3, seed: "crown" },
  shear: { height: 2, exponent: 0.2 },
};

/** Two square cards whose `v` runs from base to tip, under a masked texture. */
function cards(): IAutoMovieModel {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const [x, z] of [[0, 0], [0.3, 0.2]] as const) {
    const first: number = positions.length / 3;
    for (const v of [0, 1])
      for (const u of [0, 1]) {
        positions.push(x + (u - 0.5) * 0.2, 1 + v * 0.2, z);
        uvs.push(u, v);
      }
    indices.push(first, first + 1, first + 3, first, first + 3, first + 2);
  }
  const mesh: IAutoMovieMesh = { positions, normals: null, uvs, indices, skin: null };
  const card: IAutoMovieMaterial = {
    id: "card",
    name: null,
    baseColor: { r: 0.3, g: 0.45, b: 0.2, a: 1, hex: null },
    opacity: 1,
    metallic: 0,
    roughness: 0.6,
    emissive: null,
    doubleSided: true,
    alphaMode: "mask",
    alphaCutoff: 0.5,
    baseColorTexture: "card",
  };
  return {
    id: "sprigs",
    name: "sprigs",
    origin: "generated",
    asset: null,
    parts: [
      {
        id: "leaves",
        name: "leaves",
        geometry: { type: "mesh", mesh },
        material: "card",
        attachedBone: null,
        transform: null,
      },
    ],
    skeleton: null,
    body: null,
    materials: [card],
    stems: {
      leaves: {
        length: 0.04,
        radius: 0.0012,
        tip: 0.0008,
        stiffness: 2e8,
        density: 900,
        leaves: 0.003,
        damping: 0.3,
      },
    },
  };
}
