import type { IAutoMovieMark } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureInspectionPaths } from "./measureInspectionPaths";

describe("measureInspectionPaths", (): void => {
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
});
