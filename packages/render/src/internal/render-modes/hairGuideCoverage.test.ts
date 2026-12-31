import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import type { IBaseColorSource } from "../material-textures/IBaseColorSource";
import { applySceneSemanticMask } from "../semantic-mask/applySceneSemanticMask";
import { sceneFixture } from "../test/engine/sceneFixture";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { applyRenderMode } from "./applyRenderMode";

function install(scene: THREE.Scene, mode: string): () => void {
  if (mode === "semantic")
    return applySceneSemanticMask({
      scene, design: { ...sceneFixture(), nodes: [] },
      mask: {
        version: 3, protocol: "automovie.semantic-mask.v3", background: "#000000",
        entries: [{ id: "card", kind: "node", label: null, color: "#00ff00", owner: null, nodes: ["card"], slot: null }],
        unaddressed: [], digest: "digest",
      },
    }).restore;
  return mode === "inverse"
    ? applyRenderMode(scene, "depth", { values: { range: "relative" } }).restore
    : applyRenderMode(scene, mode).restore;
}

for (const mode of ["normal", "depth", "inverse", "mask", "semantic", "outline", "graphics", "albedo"] as const) {
  test(`hair cutouts keep grouped coverage through ${mode} and retire only owned materials`, (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const map: THREE.Texture = new THREE.Texture();
    const alphaMap: THREE.Texture = new THREE.Texture();
    alphaMap.channel = 1;
    alphaMap.matrixAutoUpdate = false;
    alphaMap.matrix.makeTranslation(0.625, 0.875);
    map.offset.set(0.125, 0.25);
    const card: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({
      alphaMap, map, alphaTest: 0.5, opacity: 0.75, side: THREE.DoubleSide, vertexColors: true,
    });
    const hidden: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ visible: false });
    const other: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ alphaTest: 0.25, map: alphaMap });
    const original: THREE.Material[] = [hidden, card, other];
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), original);
    mesh.name = "card";
    scene.add(mesh);
    let borrowed: number = 0;
    let retired: number = 0;
    for (const material of original) material.addEventListener("dispose", (): void => void ++borrowed);
    for (const texture of [map, alphaMap]) texture.addEventListener("dispose", (): void => void ++borrowed);
    const restore: () => void = install(scene, mode);
    function check(slots: THREE.Material | THREE.Material[]): void {
      assert.ok(Array.isArray(slots));
      assert.equal(slots.length, 3);
      assert.equal(slots[0]!.visible, false);
      const masked: IBaseColorSource = slots[1]!;
      assert.equal(masked.side, THREE.DoubleSide);
      assert.equal(masked.opacity, 0.75);
      assert.equal(masked.alphaTest, 0.5);
      assert.equal(masked.vertexColors, true);
      assert.equal(masked.map, map);
      assert.equal(masked.alphaMap, alphaMap);
      assert.equal(slots[2]!.alphaTest, 0.25);
      if (mode === "semantic") assert.equal(masked.color?.getHex(), 0x00ff00);
      const shader: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(
        masked, masked instanceof THREE.ShaderMaterial ? masked
          : masked instanceof THREE.MeshNormalMaterial ? THREE.ShaderLib.normal : THREE.ShaderLib.basic,
      );
      assert.match(shader.vertexShader, /#include <uv_vertex>/);
      assert.match(shader.vertexShader, /#include <morphcolor_vertex>/);
      assert.match(shader.fragmentShader, /#include <alphamap_fragment>\s+#include <alphatest_fragment>/);
      if (masked instanceof THREE.ShaderMaterial) {
        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 4);
        masked.onBeforeRender(
          {} as THREE.WebGLRenderer, scene, camera, mesh.geometry, mesh, new THREE.Group(),
        );
        if (mode === "depth") {
          assert.equal(masked.uniforms.depthScale!.value, -1 / 4);
          camera.far = 8;
          masked.onBeforeRender(
            {} as THREE.WebGLRenderer, scene, camera, mesh.geometry, mesh, new THREE.Group(),
          );
          assert.equal(masked.uniforms.depthScale!.value, -1 / 8);
        }
        assert.deepEqual(map.matrix.elements.slice(6, 8), [0.125, 0.25]);
        assert.deepEqual(alphaMap.matrix.elements.slice(6, 8), [0.625, 0.875]);
        assert.equal(masked.uniforms.map!.value, map);
        assert.equal(masked.uniforms.alphaMap!.value, alphaMap);
        assert.equal(masked.uniforms.mapTransform!.value, map.matrix);
        assert.equal(masked.uniforms.alphaMapTransform!.value, alphaMap.matrix);
        assert.equal(masked.uniforms.opacity!.value, 0.75);
        assert.equal(masked.uniforms.alphaTest!.value, 0.5);
      }
      if (mode === "semantic" || mode === "mask") {
        assert.doesNotMatch(shader.fragmentShader, /#include <map_fragment>/);
        assert.match(shader.fragmentShader, /diffuseColor\.a\s*\*=/);
        assert.match(shader.vertexShader, /instanceColor/);
      }
      for (const material of slots) material.addEventListener("dispose", (): void => void ++retired);
    }
    check(mesh.material);
    restore();
    restore();
    assert.equal(mesh.material, original);
    assert.deepEqual(scene.children, [mesh]);
    assert.equal(retired, 0);
    assert.equal(borrowed, 0);
    for (const material of original) material.dispose();
    assert.equal(retired, 3);
    mesh.geometry.dispose();
    map.dispose();
    alphaMap.dispose();
  });
}

// The three ways to a pass: a slot of a palette, a shader of its own, the semantic mask.
for (const mode of ["mask", "depth", "semantic"] as const)
  test(`a failed second ${mode} slot restores the entire scene`, (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const background: THREE.Color = new THREE.Color(0x245999);
    scene.background = background;
    const first: THREE.Mesh = new THREE.Mesh();
    const prior: THREE.Material | THREE.Material[] = first.material;
    const failure: Error = new Error("broken coverage");
    const broken: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    Object.defineProperty(broken, "alphaTest", { get: (): never => { throw failure; } });
    const original: THREE.Material[] = [new THREE.MeshBasicMaterial(), broken];
    const last: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), original);
    scene.add(first, last);
    assert.throws((): void => void install(scene, mode), (error: unknown): boolean => error === failure);
    assert.equal(first.material, prior);
    assert.equal(last.material, original);
    assert.equal(scene.background, background);
    assert.deepEqual(scene.children, [first, last]);
    first.geometry.dispose();
    last.geometry.dispose();
    for (const material of [prior, ...original].flat()) material.dispose();
  });

test("a palette shares equal hair bindings and isolates different ones", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const group: THREE.Group = new THREE.Group();
  const card: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ alphaTest: 0.5 });
  const other: THREE.MeshStandardMaterial = card.clone();
  const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), [card, card, other]);
  const sibling: THREE.Mesh = new THREE.Mesh(mesh.geometry, card);
  group.add(mesh, sibling);
  scene.add(group);
  const restore: () => void = install(scene, "mask");
  assert.ok(Array.isArray(mesh.material));
  assert.equal(mesh.material[0], mesh.material[1]);
  assert.equal(mesh.material[0], sibling.material);
  assert.notEqual(mesh.material[0], mesh.material[2]);
  restore();
  mesh.geometry.dispose();
  card.dispose();
  other.dispose();
});
