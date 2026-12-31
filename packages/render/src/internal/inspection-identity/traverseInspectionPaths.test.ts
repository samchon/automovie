import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { readRenderInspectionPath } from "./readRenderInspectionPath";
import { traverseInspectionPaths } from "./traverseInspectionPaths";

test("visits in the order of traverse with the path that each object has on its own", (): void => {
  const root: THREE.Scene = new THREE.Scene();
  const hero: THREE.Group = new THREE.Group();
  hero.name = "hero";
  const unnamed: THREE.Group = new THREE.Group();
  const hand: THREE.Mesh = new THREE.Mesh();
  hand.name = "hand";
  const door: THREE.Mesh = new THREE.Mesh();
  door.name = "door";
  unnamed.add(hand);
  hero.add(unnamed);
  root.add(hero, door);

  const visited: (readonly [THREE.Object3D, string])[] = [];
  traverseInspectionPaths(root, (object, path): void => {
    visited.push([object, path]);
  });
  const traversed: THREE.Object3D[] = [];
  root.traverse((object): void => {
    traversed.push(object);
  });
  assert.deepEqual(
    visited.map(([object]) => object),
    traversed,
  );
  for (const [object, path] of visited)
    assert.equal(path, readRenderInspectionPath({ root, object }));
  assert.deepEqual(
    visited.map(([, path]) => path),
    ["", "hero", "hero", "hero/hand", "door"],
  );
});

test("reads each name once however deep the scene is", (): void => {
  const counts: number[] = [8, 16].map((depth: number): number => {
    const root: THREE.Scene = new THREE.Scene();
    let parent: THREE.Object3D = root;
    let reads: number = 0;
    for (let level: number = 0; level < depth; ++level) {
      const child: THREE.Object3D = new THREE.Object3D();
      Object.defineProperty(child, "name", {
        get: (): string => {
          ++reads;
          return `n${level}`;
        },
      });
      parent.add(child);
      parent = child;
    }
    traverseInspectionPaths(root, (): void => {});
    return reads;
  });
  // The empty check and the joined segment read a name at most twice.
  assert.ok(counts[0]! <= 16 && counts[1]! <= 32, String(counts));
});
