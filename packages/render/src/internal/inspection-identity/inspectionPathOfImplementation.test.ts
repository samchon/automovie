import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { findInspectionSubjects } from "./findInspectionSubjects";
import { inspectionEntityPathOfImplementation } from "./inspectionEntityPathOfImplementation";
import { inspectionPathOfImplementation } from "./inspectionPathOfImplementation";

function named(name: string, parent?: THREE.Object3D): THREE.Object3D {
  const object: THREE.Object3D = new THREE.Object3D();
  object.name = name;
  parent?.add(object);
  return object;
}

describe("inspectionPathOfImplementation", (): void => {
  test("joins the names below the root down to the object", (): void => {
    const root: THREE.Object3D = named("scene");
    const hero: THREE.Object3D = named("hero", root);
    const arm: THREE.Object3D = named("arm.L", named("torso", hero));
    assert.equal(inspectionPathOfImplementation(root, arm), "hero/torso/arm.L");
    assert.equal(inspectionPathOfImplementation(root, hero), "hero");
  });

  test("skips unnamed objects, so an unnamed mesh takes its nearest named ancestor's path", (): void => {
    const root: THREE.Object3D = named("scene");
    const mesh: THREE.Object3D = named("", named("", named("hero", root)));
    assert.equal(inspectionPathOfImplementation(root, mesh), "hero");
    assert.equal(inspectionPathOfImplementation(root, named("", root)), "");
  });

  test("gives the root the empty path and splits a name holding / into segments", (): void => {
    const root: THREE.Object3D = named("scene");
    assert.equal(inspectionPathOfImplementation(root, root), "");
    assert.equal(inspectionPathOfImplementation(root, named("a/b", root)), "a/b");
  });

  test("refuses an object outside the root", (): void => {
    const root: THREE.Object3D = named("scene");
    assert.throws(
      () => inspectionPathOfImplementation(root, named("stray", named("elsewhere"))),
      /Object "stray" is not beneath the inspected root "scene"/,
    );
  });

  test("Carry inspection paths and sibling ordinals through the existing scene traversal", (): void => {
    for (const size of [8, 16]) {
      // 1. Deep chain of size nodes: zero parent-chain walks during findInspectionSubjects
      //    vs quadratic N*(N+1)/2 parent reads in per-object inspectionEntityPathOfImplementation.
      const chainRoot: THREE.Object3D = named("scene");
      const chainNodes: THREE.Object3D[] = [];
      let parentReads: number = 0;
      let cursor: THREE.Object3D = chainRoot;
      for (let i: number = 0; i < size; ++i) {
        const node: THREE.Object3D = named(`n${i}`, cursor);
        chainNodes.push(node);
        cursor = node;
      }
      for (const node of chainNodes) {
        const actualParent: THREE.Object3D | null = node.parent;
        Object.defineProperty(node, "parent", {
          configurable: true,
          get(): THREE.Object3D | null {
            ++parentReads;
            return actualParent;
          },
          set(): void {},
        });
      }
      const deepEntity: string = chainNodes.map((n) => n.name).join("/");
      const foundChain = findInspectionSubjects(chainRoot, new Set([`${deepEntity}/extra`]));
      assert.equal(foundChain.size, 0);
      assert.equal(parentReads, 0);

      // Control: calling inspectionEntityPathOfImplementation per node walks N*(N+1)/2 parent links.
      const frontiers = new Map();
      for (const node of chainNodes) {
        inspectionEntityPathOfImplementation(chainRoot, node, frontiers);
      }
      assert.equal(parentReads, (size * (size + 1)) / 2);

      // 2. Unnamed siblings below a named node: linear child accesses (no indexOf scan).
      const sibRoot: THREE.Object3D = named("scene");
      const owner: THREE.Object3D = named("hero", sibRoot);
      const unnamed: THREE.Object3D[] = [];
      for (let i: number = 0; i < size; ++i) unnamed.push(named("", owner));
      let childReads: number = 0;
      const origChildren = owner.children;
      owner.children = new Proxy(origChildren, {
        get(target, prop, receiver): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++childReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const wanted = new Set(unnamed.map((_, i) => `hero.children[${i}]`));
      const foundUnnamed = findInspectionSubjects(sibRoot, wanted);
      assert.equal(foundUnnamed.size, size);
      // One traversal of owner's children (size reads, plus frontierOf if any named descendant existed = 0).
      assert.ok(childReads <= size * 2, `childReads=${childReads} for size=${size}`);

      // Control: calling inspectionEntityPathOfImplementation on each unnamed child does N*(N+1)/2 indexOf reads.
      childReads = 0;
      const sibFrontiers = new Map();
      for (const u of unnamed) {
        const entity = inspectionEntityPathOfImplementation(sibRoot, u, sibFrontiers);
        assert.ok(foundUnnamed.has(entity));
      }
      assert.equal(childReads, (size * (size + 1)) / 2);
    }

    // 3. Equal names (direct and under an unnamed wrapper), opaque names, hierarchy edit and undo,
    //    and missing-parent rejection.
    const root: THREE.Object3D = named("scene");
    const group: THREE.Object3D = named("a/b", root);
    const directDup: THREE.Object3D = named("dup", group);
    const wrapper: THREE.Object3D = named("", group);
    const wrappedDup: THREE.Object3D = named("dup", wrapper);
    const expectedIds: string[] = [
      inspectionEntityPathOfImplementation(root, directDup),
      inspectionEntityPathOfImplementation(root, wrapper),
      inspectionEntityPathOfImplementation(root, wrappedDup),
    ];
    assert.deepEqual(expectedIds, ["a/b/dup#0", "a/b.children[1]", "a/b/dup#1"]);
    const found = findInspectionSubjects(root, new Set(expectedIds));
    for (const id of expectedIds) assert.ok(found.has(id), id);
    assert.equal(found.get("a/b/dup#0")?.path, "a/b/dup");
    assert.equal(found.get("a/b/dup#1")?.path, "a/b/dup");

    // Hierarchy edit & undo.
    wrapper.remove(wrappedDup);
    assert.equal(inspectionEntityPathOfImplementation(root, directDup), "a/b/dup");
    assert.equal(findInspectionSubjects(root, new Set(["a/b/dup#0"])).size, 0);
    wrapper.add(wrappedDup);
    assert.equal(findInspectionSubjects(root, new Set(["a/b/dup#1"])).size, 1);

    // Missing parent throws loudly.
    assert.throws(
      () => inspectionEntityPathOfImplementation(root, named("orphan")),
      /is not beneath the inspected root/u,
    );
  });
});
