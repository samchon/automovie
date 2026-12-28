import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMark } from "@automovie/interface";
import * as THREE from "three";

import { measureInspectionPaths } from "./measureInspectionPaths";

describe("measureInspectionPaths", (): void => {
  test("joins children upwards without including siblings in their own bounds", (): void => {
    const parent: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2));
    const child: THREE.Mesh = new THREE.Mesh(parent.geometry);
    const other: THREE.Mesh = new THREE.Mesh(parent.geometry);
    const bridge: THREE.Group = new THREE.Group();
    child.position.x = 6;
    other.position.x = -3;
    bridge.add(child);
    parent.add(bridge, other);
    const measured = measureInspectionPaths({
      objects: [{ path: "child", object: child }, { path: "parent", object: parent }],
      marks: [],
      choose: (): boolean => true,
    });
    assert.deepEqual(measured, [
      { path: "child", min: { x: 5, y: -1, z: -1 }, max: { x: 7, y: 1, z: 1 } },
      { path: "parent", min: { x: -4, y: -1, z: -1 }, max: { x: 7, y: 1, z: 1 } },
    ]);
  });

  test("poses the leaf once for nested selections in either order and again after motion", (): void => {
    const reads: number[] = [];
    for (const depth of [8, 16]) {
      const objects = Array.from({ length: depth }, (_, i) => ({
        path: String(i),
        object: new THREE.Mesh(),
      }));
      for (let i: number = 1; i < depth; ++i) {
        objects[i]!.object.position.x = 1;
        objects[i - 1]!.object.add(objects[i]!.object);
      }
      const leaf: THREE.Mesh = objects[depth - 1]!.object;
      leaf.geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5], 3));
      const pose = leaf.getVertexPosition.bind(leaf);
      let calls: number = 0;
      leaf.getVertexPosition = (index: number, point: THREE.Vector3): THREE.Vector3 => {
        ++calls;
        return pose(index, point);
      };
      for (const y of [0, 5]) {
        objects[0]!.object.position.y = y;
        const selected = y === 0 ? objects : objects.slice().reverse();
        const measured = measureInspectionPaths({ objects: selected, marks: [], choose: () => true });
        assert.deepEqual(measured, selected.map(({ path }) => ({
          path,
          min: { x: depth - 1, y: y + 1, z: 2 },
          max: { x: depth + 2, y: y + 4, z: 5 },
        })));
        reads.push(calls);
        calls = 0;
      }
    }
    assert.deepEqual(reads, [2, 2, 2, 2]);
  });

  test("keeps independent instance bounds below hidden parents and skips empty paths", (): void => {
    const root: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2));
    root.position.x = 1;
    const hidden: THREE.Group = new THREE.Group();
    hidden.visible = false;
    hidden.position.x = 10;
    root.add(hidden);
    const leaf: THREE.InstancedMesh = new THREE.InstancedMesh(root.geometry, root.material, 2);
    leaf.setMatrixAt(1, new THREE.Matrix4().makeTranslation(3, 0, 0));
    hidden.add(leaf);
    const measured = measureInspectionPaths({
      objects: [
        { path: "part", object: new THREE.Mesh() },
        { path: "whole", object: root },
        { path: "part", object: leaf },
        { path: "alias", object: leaf },
      ],
      marks: [],
      choose: () => true,
    });
    assert.deepEqual(measured, [
      { path: "whole", min: { x: 0, y: -1, z: -1 }, max: { x: 2, y: 1, z: 1 } },
      { path: "part", min: { x: 10, y: -1, z: -1 }, max: { x: 15, y: 1, z: 1 } },
      { path: "alias", min: { x: 10, y: -1, z: -1 }, max: { x: 15, y: 1, z: 1 } },
    ]);
  });

  const arrow: IAutoMovieMark = {
    path: "body",
    kind: "axis",
    label: "Axis",
    color: 0,
    shape: { type: "arrows", origins: [0, 0, 0], vectors: [1, 0, 4] },
    flagged: false,
    anchor: null,
  };

  test("unites an object's bounds with its marks' world endpoints under the first instance", (): void => {
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(2, 2, 2);
    const anchor: THREE.InstancedMesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), 2);
    anchor.position.y = 2;
    anchor.setMatrixAt(0, new THREE.Matrix4().makeTranslation(3, 0, 0));
    anchor.setMatrixAt(1, new THREE.Matrix4().makeTranslation(100, 0, 0));
    const measured = measureInspectionPaths({
      objects: [{ path: "body", object: new THREE.Mesh(geometry) }],
      marks: [{ mark: arrow, anchor }],
      choose: (): boolean => true,
    });
    // The box reaches ±1; the arrow runs from (3, 2, 0) to (4, 2, 4).
    assert.deepEqual(measured, [{ path: "body", min: { x: -1, y: -1, z: -1 }, max: { x: 4, y: 2, z: 4 } }]);
  });

  test("keeps chosen, nonempty paths in first-seen object-then-mark order", (): void => {
    const object: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2));
    const measured = measureInspectionPaths({
      objects: [
        { path: "skipped", object },
        { path: "body", object },
      ],
      marks: [
        { mark: { ...arrow, path: "pointer" }, anchor: null },
        { mark: { ...arrow, path: "empty", shape: { type: "points", points: [] } }, anchor: null },
        { mark: { ...arrow, path: "skipped" }, anchor: null },
      ],
      choose: (path: string): boolean => path !== "skipped",
    });
    assert.deepEqual(
      measured.map((entry) => entry.path),
      ["body", "pointer"],
    );
    assert.deepEqual(measured[1], { path: "pointer", min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 0, z: 4 } });
  });

  test("reads arrow origins and vectors once without allocating a mapped tip array", (): void => {
    const rawOrigins: number[] = Array.from({ length: 60 }, (_, i) => i * 0.5);
    const rawVectors: number[] = Array.from({ length: 60 }, () => 1.5);
    let originReads: number = 0;
    let vectorReads: number = 0;
    const origins: number[] = new Proxy(rawOrigins, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++originReads;
        return Reflect.get(target, prop, target);
      },
    });
    const vectors: number[] = new Proxy(rawVectors, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++vectorReads;
        return Reflect.get(target, prop, target);
      },
    });
    const measured = measureInspectionPaths({
      objects: [],
      marks: [
        {
          mark: {
            ...arrow,
            path: "arrows",
            shape: { type: "arrows", origins, vectors },
          },
          anchor: null,
        },
      ],
      choose: (): boolean => true,
    });
    assert.equal(measured.length, 1);
    assert.deepEqual(measured[0], {
      path: "arrows",
      min: { x: 0, y: 0.5, z: 1 },
      max: { x: 28.5 + 1.5, y: 29 + 1.5, z: 29.5 + 1.5 },
    });
    // Old code ran `shape.origins.map(...)` and then walked both arrays (2 * 60 = 120 origin reads).
    assert.equal(originReads, rawOrigins.length);
    assert.equal(vectorReads, rawVectors.length);
  });
});
