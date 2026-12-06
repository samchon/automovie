import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateGeometryPhysicalVertices } from "./validateGeometryPhysicalVertices";

function segment(): THREE.BufferGeometry {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0], 3));
  return geometry;
}

describe("validateGeometryPhysicalVertices", (): void => {
  test("admits one reference or null per resident Float32 XYZ vertex", (): void => {
    assert.doesNotThrow((): void =>
      validateGeometryPhysicalVertices(segment(), {
        sources: [{ domain: "edge", id: 3 }],
        vertices: [0, null],
      }),
    );
  });

  test("refuses positions that are absent, not XYZ, normalized or not Float32", (): void => {
    const absent: THREE.BufferGeometry = new THREE.BufferGeometry();
    const planar: THREE.BufferGeometry = new THREE.BufferGeometry();
    planar.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 1, 0], 2));
    const normalized: THREE.BufferGeometry = new THREE.BufferGeometry();
    normalized.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3, true));
    const integral: THREE.BufferGeometry = new THREE.BufferGeometry();
    integral.setAttribute("position", new THREE.Uint16BufferAttribute([0, 0, 0, 1, 0, 0], 3));
    for (const geometry of [absent, planar, normalized, integral])
      assert.throws(
        (): void => validateGeometryPhysicalVertices(geometry, { sources: [], vertices: [null, null] }),
        /^Error: Physical source correspondence needs resident Float32 XYZ\.$/,
      );
  });

  test("forwards the engine refusal for a row count that differs from the vertex count", (): void => {
    assert.throws(
      (): void => validateGeometryPhysicalVertices(segment(), { sources: [], vertices: [null] }),
      /^Error: Mesh physicalVertices needs one source reference or null per render vertex\.$/,
    );
  });

  test("refuses one source placed at two different coordinates", (): void => {
    assert.throws(
      (): void =>
        validateGeometryPhysicalVertices(segment(), {
          sources: [{ domain: "edge", id: 3 }],
          vertices: [0, 0],
        }),
      /aliases disagree on the coordinate grid/,
    );
  });
});
