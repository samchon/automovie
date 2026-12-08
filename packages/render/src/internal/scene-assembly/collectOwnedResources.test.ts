import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieMaterial, IAutoMovieModel, IAutoMoviePrimitiveShape } from "@automovie/interface";

import { AutoMovieRenderSceneLayout, AutoMovieRenderSceneResource } from "../../index";
import { createModel } from "../test/engine/createModel";
import { primitivePart } from "../test/engine/primitivePart";
import { collectOwnedResources } from "./collectOwnedResources";

/** A skinned mesh bound to a two-bone skeleton, with its own geometry and material. */
function skinned(): { mesh: THREE.SkinnedMesh; skeleton: THREE.Skeleton } {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0], 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0], 4));
  const mesh: THREE.SkinnedMesh = new THREE.SkinnedMesh(geometry, new THREE.MeshBasicMaterial());
  const skeleton: THREE.Skeleton = new THREE.Skeleton([new THREE.Bone(), new THREE.Bone()]);
  mesh.bind(skeleton);
  return { mesh, skeleton };
}

describe("collectOwnedResources", (): void => {
  test("lists an empty subtree and a mesh-free subtree as nothing", (): void => {
    const group: THREE.Group = new THREE.Group();
    group.add(new THREE.Object3D(), new THREE.PointLight());
    assert.deepEqual(collectOwnedResources(group), []);
  });

  test("lists geometry, then materials, with sharing across meshes collapsed by identity", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry();
    const shared: THREE.Material = new THREE.MeshBasicMaterial();
    const own: THREE.Material = new THREE.MeshStandardMaterial();
    const other: THREE.BufferGeometry = new THREE.SphereGeometry();
    const group: THREE.Group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, shared), new THREE.Mesh(geometry, [shared, own]), new THREE.Mesh(other, own));
    assert.deepEqual(collectOwnedResources(group), [geometry, other, shared, own]);
  });

  test("includes custom depth and distance materials of a mesh", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    const depth: THREE.MeshDepthMaterial = new THREE.MeshDepthMaterial();
    const distance: THREE.MeshDistanceMaterial = new THREE.MeshDistanceMaterial();
    mesh.customDepthMaterial = depth;
    mesh.customDistanceMaterial = distance;
    const found: readonly { dispose(): void }[] = collectOwnedResources(mesh);
    assert.equal(found.length, 4);
    assert.ok(found.includes(depth));
    assert.ok(found.includes(distance));
  });

  test("collects textures only when asked, between the materials and the skeletons", (): void => {
    const map: THREE.Texture = new THREE.Texture();
    const normal: THREE.Texture = new THREE.Texture();
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ map, normalMap: normal });
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry();
    const group: THREE.Group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, material));
    assert.deepEqual(collectOwnedResources(group), [geometry, material]);
    assert.deepEqual(collectOwnedResources(group, false), [geometry, material]);
    const owned: readonly { dispose(): void }[] = collectOwnedResources(group, true);
    assert.equal(owned.length, 4);
    assert.deepEqual(owned.slice(0, 2), [geometry, material]);
    assert.deepEqual(new Set(owned.slice(2)), new Set([map, normal]));
  });

  test("lists the skeleton of a skinned mesh last, once for meshes that share it", (): void => {
    const { mesh, skeleton } = skinned();
    const twin: THREE.SkinnedMesh = new THREE.SkinnedMesh(mesh.geometry, mesh.material);
    twin.bind(skeleton);
    const group: THREE.Group = new THREE.Group();
    group.add(mesh, twin);
    const found: readonly { dispose(): void }[] = collectOwnedResources(group, true);
    assert.deepEqual(found, [mesh.geometry, mesh.material, skeleton]);
  });

  test("snapshots the subtree before any disposal can change it", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry();
    const material: THREE.Material = new THREE.MeshBasicMaterial();
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
    const group: THREE.Group = new THREE.Group();
    group.add(mesh);
    const found: readonly { dispose(): void }[] = collectOwnedResources(group);
    group.remove(mesh);
    mesh.material = new THREE.MeshBasicMaterial();
    assert.deepEqual(found, [geometry, material]);
  });
});

describe("collision proxies", (): void => {
  /**
   * A transparent collision proxy stays in the model part lookup, and its mesh
   * owns a false visibility flag independent of the material used for drawing.
   *
   * Scenarios:
   * 1. A box with zero-opacity blend and no transmission is hidden.
   * 2. The same geometry with an opaque material is visible.
   *
   */
  test("keeps a transparent collision proxy in the part lookup with its own hidden flag", (): void => {
    const base: IAutoMovieModel = createModel(null);
    const solid: IAutoMovieMaterial | undefined = base.materials[0];
    if (solid === undefined) throw new Error("The box fixture needs a material");
    const proxy: IAutoMovieMaterial = {
      ...solid,
      id: "collision",
      alphaMode: "blend",
      opacity: 0,
      transmission: 0,
    };
    const box: IAutoMoviePrimitiveShape = {
      type: "box",
      width: 1,
      height: 1,
      depth: 1,
    };
    const built: ReturnType<typeof AutoMovieRenderSceneLayout.buildModel> =
      AutoMovieRenderSceneLayout.buildModel({
        ...base,
        materials: [solid, proxy],
        parts: [
          { ...primitivePart("collision", box), material: proxy.id },
          { ...primitivePart("surface", box), material: solid.id },
        ],
      });
    try {
      assert.deepEqual(built.parts.get("collision")?.visible,
        false,
      );
      assert.deepEqual(built.parts.get("surface")?.visible,
        true,
      );
    } finally {
      for (const resource of AutoMovieRenderSceneResource.collectOwnedResources(built.object))
        resource.dispose();
    }
  });
});
