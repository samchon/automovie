import type { IAutoMovieMaterial } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { bindShadowMask } from "../environment-lighting/bindShadowMask";
import type { IFilmIndirectStage } from "../film-compositing/IFilmIndirectStage";
import { createFilmIndirectStage } from "../film-compositing/createFilmIndirectStage";
import { disposeFilmIndirectStage } from "../film-compositing/disposeFilmIndirectStage";
import { resolveFilmOcclusionMaterial } from "../film-compositing/resolveFilmOcclusionMaterial";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { buildRenderMaterial } from "./buildRenderMaterial";

test("a hair card carries its cutout to film depth, directional and point shadows", (): void => {
  // Two texels straddle the half-coverage edge. RGB is white, so a
  // linear tint at unit exposure must remain unchanged under the mask.
  const map: THREE.DataTexture = new THREE.DataTexture(
    Uint8Array.of(255, 255, 255, 127, 255, 255, 255, 128), 2, 1,
  );
  const input: IAutoMovieMaterial = {
    id: "card", name: null, baseColor: { r: 0.25, g: 0.125, b: 0.0625, a: 1, hex: null },
    opacity: 1, metallic: 0, roughness: 0.5, emissive: null, doubleSided: true,
    anisotropy: { strength: 0.5, rotationDeg: 90, texture: null },
    alphaMode: "mask", alphaCutoff: 0.5, baseColorTexture: "coverage",
  };
  const card: THREE.MeshPhysicalMaterial = buildRenderMaterial(input, (): THREE.DataTexture => map);
  const mesh: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(), card);
  const stage: IFilmIndirectStage = createFilmIndirectStage();
  const depth: THREE.MeshDepthMaterial = new THREE.MeshDepthMaterial();
  const distance: THREE.MeshDistanceMaterial = new THREE.MeshDistanceMaterial();
  const camera: THREE.Camera = new THREE.Camera();
  const scene: THREE.Scene = new THREE.Scene();
  let refreshes: number = 0;
  const renderer: THREE.WebGLRenderer = {
    state: {
      useProgram(program: WebGLProgram | null): boolean {
        assert.equal(program, null);
        ++refreshes;
        return true;
      },
    },
  } as THREE.WebGLRenderer;
  try {
    assert.equal(card.map, map);
    assert.equal(map.colorSpace, THREE.SRGBColorSpace);
    assert.equal(card.color.r, 0.25);
    assert.equal(card.color.g, 0.125);
    assert.equal(card.color.b, 0.0625);
    assert.equal(card.transparent, false);
    assert.equal(card.side, THREE.DoubleSide);
    assert.equal(card.anisotropy, 0.5);
    assert.equal(card.anisotropyRotation, Math.PI / 2);
    const normal: THREE.MeshNormalMaterial = resolveFilmOcclusionMaterial(
      stage, null, false, false, false, card, new Map(),
    );
    const shader: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(normal, THREE.ShaderLib.normal);
    assert.match(shader.fragmentShader, /<map_fragment>[\s\S]*<alphatest_fragment>[\s\S]*<normal_fragment_begin>/u);
    assert.equal(Reflect.get(normal, "map"), map);
    bindShadowMask(mesh);
    for (const shadow of [depth, distance]) {
      // WebGLShadowMap selects these fields before onBeforeShadow.
      shadow.map = card.map;
      shadow.alphaTest = card.alphaTest;
      shadow.opacity = 0;
      mesh.onBeforeShadow(renderer, scene, camera, camera, mesh.geometry, shadow, new THREE.Group());
      assert.equal(shadow.map, map);
      assert.match(shadow.customProgramCacheKey(), /shadow-mask/u);
    }
    assert.equal(refreshes, 2);
    const pixels: THREE.TypedArray | null = map.image.data;
    assert.ok(pixels instanceof Uint8Array);
    for (const pass of [card, normal, depth, distance]) {
      assert.equal(pass.depthWrite, true);
      assert.equal(pass.opacity, 1);
      assert.equal(pass.alphaTest, 0.5);
      assert.ok(pass.opacity * pixels[3]! / 255 < pass.alphaTest);
      assert.ok(pass.opacity * pixels[7]! / 255 >= pass.alphaTest);
    }
  } finally {
    disposeFilmIndirectStage(stage);
    depth.dispose();
    distance.dispose();
    mesh.geometry.dispose();
    card.dispose();
    map.dispose();
  }
});
