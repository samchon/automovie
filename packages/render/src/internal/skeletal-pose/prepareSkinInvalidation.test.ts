import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { invalidateSkinnedPose } from "./invalidateSkinnedPose";
import { prepareSkinInvalidation } from "./prepareSkinInvalidation";

/** Bounds of the skins under a body after each write of its pose. */
describe("prepareSkinInvalidation", (): void => {
  /** A strip on one bone, with the class of this package or that of three.js. */
  function strip(own: boolean): THREE.SkinnedMesh {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry()
      .setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3))
      .setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Array<number>(12).fill(0), 4))
      .setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
    const mesh: THREE.SkinnedMesh = own
      ? new PosedSkinnedMesh(geometry, new THREE.MeshBasicMaterial())
      : new THREE.SkinnedMesh(geometry, new THREE.MeshBasicMaterial());
    const bone: THREE.Bone = new THREE.Bone();
    mesh.add(bone);
    mesh.bind(new THREE.Skeleton([bone]));
    return mesh;
  }
  /** Give each mesh bounds of its last pose, and tell which of them an invalidation cleared. */
  function cleared(meshes: readonly THREE.SkinnedMesh[], invalidate: () => void): boolean[] {
    for (const mesh of meshes) {
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
    }
    invalidate();
    return meshes.map(({ boundingBox, boundingSphere }): boolean =>
      boundingBox === null && boundingSphere === null);
  }

  test("only the current owner observes a moved subtree", () => {
    const branch = new THREE.Group(), nested = new THREE.Group();
    branch.add(nested);
    const own = prepareSkinInvalidation(branch);
    const roots = Array.from({ length: 8 }, () => new THREE.Group());
    const walks = roots.map(() => 0);
    const invalidate = roots.map((root, i) => {
      root.traverse = function (visit): void {
        walks[i] = walks[i]! + 1;
        THREE.Object3D.prototype.traverse.call(this, visit);
      };
      root.add(branch);
      return prepareSkinInvalidation(root);
    });
    for (const refresh of invalidate) refresh();
    walks.fill(0);
    const mesh = strip(false);
    nested.add(mesh);
    for (const [i, refresh] of invalidate.entries())
      assert.deepEqual(cleared([mesh], refresh), [i === roots.length - 1]);
    assert.deepEqual(walks, [0, 0, 0, 0, 0, 0, 0, 1]);
    assert.deepEqual(cleared([mesh], own), [true]);
  });

  test("walks a body once for ten writes, whoever asks", (): void => {
    const [ours, foreign] = [strip(true), strip(false)];
    const root: THREE.Group = new THREE.Group().add(new THREE.Group().add(ours), foreign);
    let walks: number = 0;
    root.traverse = function (visit): void {
      ++walks;
      THREE.Object3D.prototype.traverse.call(this, visit);
    };
    const invalidate: () => void = prepareSkinInvalidation(root);
    for (let write: number = 0; write < 10; ++write)
      assert.deepEqual(
        cleared([ours, foreign], write % 2 === 0 ? invalidate : (): void => invalidateSkinnedPose(root)),
        [true, true],
      );
    assert.equal(walks, 1);
  });

  test("follows skins that are hung under the body or taken off later, at any depth", (): void => {
    const [first, late] = [strip(true), strip(false)];
    const root: THREE.Group = new THREE.Group().add(first);
    const invalidate: () => void = prepareSkinInvalidation(root);
    assert.deepEqual(cleared([first], invalidate), [true]);

    // An empty group is hung first and filled afterwards, as a graphic on a surface is.
    const group: THREE.Group = new THREE.Group();
    root.add(group);
    assert.deepEqual(cleared([first], invalidate), [true]);
    group.add(late);
    assert.deepEqual(cleared([first, late], invalidate), [true, true]);

    group.removeFromParent();
    assert.deepEqual(cleared([first, late], invalidate), [true, false]);
  });
});
