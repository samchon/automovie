import assert from "node:assert/strict";
import { ulps } from "@automovie/config";
import * as THREE from "three";
import { describe, test } from "vitest";

import { listCycleRows } from "./listCycleRows";
import { writeCycleInfluences } from "./writeCycleInfluences";

/** A mesh of three vertices along y on a joint at the origin and one at 1 m. */
function limb(): { readonly root: THREE.Group; readonly mesh: THREE.SkinnedMesh; readonly bones: readonly THREE.Bone[] } {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 1, 0, 0, 2, 0], 3));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0], 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 0.25, 0.25, 0, 0, 1, 0, 0, 0], 4));
  const mesh: THREE.SkinnedMesh = new THREE.SkinnedMesh(geometry, new THREE.MeshBasicMaterial());
  mesh.name = "limb";
  const bones: readonly THREE.Bone[] = ["upper", "lower"].map((name): THREE.Bone => Object.assign(new THREE.Bone(), { name }));
  bones[1]!.position.y = 1;
  bones[0]!.add(bones[1]!);
  const root: THREE.Group = new THREE.Group();
  root.add(mesh, bones[0]!);
  root.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton([...bones]));
  return { root, mesh, bones };
}

describe("rows of a baked cycle", (): void => {
  test("bend a skin by its joints as three.js does", (): void => {
    const { root, mesh, bones } = limb();
    const { rows, joints } = listCycleRows([mesh]);
    assert.deepEqual([rows.map(({ name }) => name), joints], [["limb", "limb/upper", "limb/lower"], [1]]);
    const flat: THREE.BufferGeometry = mesh.geometry.clone();
    writeCycleInfluences(flat, 0, joints[0]!);
    assert.deepEqual([...flat.getAttribute("automovieRows").array], [1, 0, 0, 0, 1, 2, 0, 0, 2, 0, 0, 0]);
    assert.deepEqual([...flat.getAttribute("automovieShares").array], [1, 0, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0]);
    assert.equal(flat.hasAttribute("skinIndex"), false);

    // The lower joint turns by a quarter about z, so the end points along -x.
    bones[1]!.rotation.z = Math.PI / 2;
    root.position.x = 3;
    root.updateMatrixWorld(true);
    const end: THREE.Vector3 = new THREE.Vector3(0, 2, 0).applyMatrix4(rows[2]!.read(new THREE.Matrix4()));
    // A product of three matrices, each a sum of four products.
    for (const [i, value] of [2, 1, 0].entries())
      assert.ok(Math.abs(end.getComponent(i) - value) <= ulps(4, 12, "double"), end.toArray().join(" "));
  });

  test("carry a mesh without a skin by its own row, and share the rows of one skeleton", (): void => {
    const { mesh } = limb();
    const plain: THREE.Mesh = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3()]));
    const twin: THREE.SkinnedMesh = new THREE.SkinnedMesh(mesh.geometry, mesh.material);
    twin.bind(mesh.skeleton, mesh.bindMatrix);
    const { rows, joints } = listCycleRows([plain, mesh, twin]);
    assert.deepEqual([rows.length, joints], [5, [null, 3, 3]]);
    writeCycleInfluences(plain.geometry, 0, null);
    assert.deepEqual([...plain.geometry.getAttribute("automovieRows").array, ...plain.geometry.getAttribute("automovieShares").array], [0, 0, 0, 0, 1, 0, 0, 0]);
  });
});