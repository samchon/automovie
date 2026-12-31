import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { applyGuideCoverage } from "../material-textures/applyGuideCoverage";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { makeInverseDepthMaterial } from "../render-modes/makeInverseDepthMaterial";
import { makeNormalizedDepthMaterial } from "../render-modes/makeNormalizedDepthMaterial";
import { makeOutlineBodyMaterial } from "../render-modes/makeOutlineBodyMaterial";
import { overrideRenderModeMaterials } from "../render-modes/overrideRenderModeMaterials";
import { prepareGuideSlots } from "../render-modes/prepareGuideSlots";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import type { IPlacedDeformation } from "./IPlacedDeformation";
import { bindVertexDeformations } from "./bindVertexDeformations";
import { castVertexDeformations } from "./castVertexDeformations";
import { createPlacedDeformation } from "./createPlacedDeformation";
import { installVertexDeformations } from "./installVertexDeformations";
import { readVertexDeformations } from "./readVertexDeformations";

describe("vertex deformations", (): void => {
  test("reach every program that draws the mesh with the same live cells", (): void => {
    const lift: IPlacedDeformation = create("lift");
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(),
      new THREE.MeshStandardMaterial(),
    );
    const scene: THREE.Scene = new THREE.Scene().add(mesh);
    const made: THREE.Material[] = [];
    bindVertexDeformations(mesh, [lift]);
    castVertexDeformations(mesh, (material: THREE.Material): void => {
      made.push(material);
    });
    const programs: [THREE.Material, { vertexShader: string; fragmentShader: string; uniforms: Record<string, THREE.IUniform> } | undefined][] = [
      [mesh.customDepthMaterial!, THREE.ShaderLib.depth],
      [mesh.customDistanceMaterial!, THREE.ShaderLib.distance],
    ];
    for (const make of [
      (): THREE.Material => new THREE.MeshNormalMaterial(),
      (): THREE.Material => new THREE.MeshBasicMaterial(),
    ]) {
      const handle: ReturnType<typeof overrideRenderModeMaterials> =
        overrideRenderModeMaterials(scene, "normal", make);
      const material: THREE.Material = mesh.material as THREE.Material;
      programs.push([
        material,
        material instanceof THREE.MeshNormalMaterial
          ? THREE.ShaderLib.normal
          : THREE.ShaderLib.basic,
      ]);
      handle.restore();
    }
    for (const make of [
      (): THREE.ShaderMaterial =>
        makeNormalizedDepthMaterial({ law: "linear", near: 0, far: 10 }),
      makeInverseDepthMaterial,
      makeOutlineBodyMaterial,
    ])
      programs.push([
        prepareGuideSlots(made, make)(mesh, 1) as THREE.Material,
        undefined,
      ]);
    for (const [material, base] of programs) {
      const shader: ReturnType<typeof compileMaterialShaderSource> =
        base === undefined
          ? compileMaterialShaderSource(material, material as THREE.ShaderMaterial)
          : compileMaterialShaderSource(material, base);
      assert.ok(shader.vertexShader.includes("transformed.y += liftHeight;"), material.type);
      assert.equal(shader.uniforms.liftHeight, lift.uniforms.liftHeight, material.type);
    }
    for (const material of made) material.dispose();
    mesh.geometry.dispose();
  });

  test("run in list order, after three's own declarations", (): void => {
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    installVertexDeformations(material, [create("first"), create("second")]);
    installVertexDeformations(material, [create("first"), create("second")]);
    assert.equal(readMaterialShaderPatches(material).length, 2);
    const { vertexShader } = compileMaterialShaderSource(material, THREE.ShaderLib.basic);
    const places: number[] = [
      "#include <batching_pars_vertex>",
      "uniform float firstHeight;",
      "void main() {",
      "transformed.y += firstHeight;",
      "transformed.y += secondHeight;",
    ].map((text: string): number => {
      assert.equal(vertexShader.split(text).length, 2, text);
      return vertexShader.indexOf(text);
    });
    assert.deepEqual([...places].sort((a: number, b: number): number => a - b), places);
    material.dispose();
  });

  test("keep a clone's list and share slots by deformation object", (): void => {
    const lift: IPlacedDeformation = create("lift");
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(),
      new THREE.MeshStandardMaterial(),
    );
    bindVertexDeformations(mesh, [lift]);
    const clone: THREE.Mesh = new THREE.Group().add(mesh).clone(true)
      .children[0] as THREE.Mesh;
    assert.deepEqual(readVertexDeformations(clone), [lift]);
    const other: THREE.Mesh = mesh.clone();
    bindVertexDeformations(other, [create("lift")]);
    const plain: THREE.Mesh = mesh.clone();
    bindVertexDeformations(plain, []);
    const made: THREE.Material[] = [];
    const slot: ReturnType<typeof prepareGuideSlots<number>> = prepareGuideSlots(
      made,
      (): THREE.Material => new THREE.MeshBasicMaterial(),
    );
    assert.equal(slot(mesh, 1), slot(clone, 1));
    assert.notEqual(slot(mesh, 1), slot(other, 1));
    assert.notEqual(slot(mesh, 1), slot(plain, 1));
    assert.equal(readMaterialShaderPatches(slot(plain, 1) as THREE.Material).length, 0);
    for (const material of made) material.dispose();
    mesh.geometry.dispose();
  });

  test("place a cutout's texture coordinates in a control picture's own program", (): void => {
    const target: THREE.ShaderMaterial = makeNormalizedDepthMaterial({
      law: "inverse",
      near: 1,
      far: 10,
    });
    const map = new THREE.Texture();
    const source = new THREE.MeshStandardMaterial({ alphaTest: 0.5, map });
    applyGuideCoverage(source, target);
    for (const chunk of ["uv_pars_vertex", "uv_vertex"])
      assert.equal(target.vertexShader.split(`#include <${chunk}>`).length, 2, chunk);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(), target);
    map.offset.x = 0.25;
    target.onBeforeRender(
      {} as THREE.WebGLRenderer, new THREE.Scene(), new THREE.PerspectiveCamera(),
      mesh.geometry, mesh, new THREE.Group(),
    );
    assert.equal(target.uniforms.mapTransform!.value.elements[6], 0.25);
    // The inverse depth line must still map one metre to white and ten to black.
    assert.equal(target.uniforms.depthScale!.value, 1 / (1 - 1 / 10));
    assert.equal(target.uniforms.depthOffset!.value, -(1 / 10) / (1 - 1 / 10));
    assert.equal(target.uniformsNeedUpdate, true);
    mesh.geometry.dispose();
    map.dispose();
    source.dispose();
    target.dispose();
  });
});

/** Raise every vertex by one live cell. */
function create(name: string): IPlacedDeformation {
  return createPlacedDeformation({
    key: name,
    uniforms: { [`${name}Height`]: { value: 1 } },
    declarations: `uniform float ${name}Height;`,
    prepare: "",
    normal: "",
    position: `transformed.y += ${name}Height;`,
    bounded: false,
  });
}
