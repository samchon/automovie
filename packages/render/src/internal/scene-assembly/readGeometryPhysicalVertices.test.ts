import type { IAutoMovieMesh } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readGeometryPhysicalVertices } from "./readGeometryPhysicalVertices";

type Physical = NonNullable<IAutoMovieMesh["physicalVertices"]>;

function segment(): THREE.BufferGeometry {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0], 3));
  return geometry;
}

describe("readGeometryPhysicalVertices", (): void => {
  test("reads absence as undefined", (): void => {
    assert.equal(readGeometryPhysicalVertices(segment()), undefined);
  });

  test("returns a detached copy each time, so edits of a result never reach the geometry", (): void => {
    const geometry: THREE.BufferGeometry = segment();
    const stored: Physical = { sources: [{ domain: "edge", id: 5 }], vertices: [0, null] };
    geometry.userData.automovieMeshPhysicalVertices = stored;
    const first: Physical | undefined = readGeometryPhysicalVertices(geometry);
    assert.deepEqual(first, { sources: [{ domain: "edge", id: 5 }], vertices: [0, null] });
    assert.notEqual(first, stored);
    first?.vertices.fill(null);
    assert.deepEqual(readGeometryPhysicalVertices(geometry), {
      sources: [{ domain: "edge", id: 5 }],
      vertices: [0, null],
    });
  });

  test("refuses a stored table that does not match the resident vertices", (): void => {
    const geometry: THREE.BufferGeometry = segment();
    geometry.userData.automovieMeshPhysicalVertices = { sources: [], vertices: [null] };
    assert.throws(
      (): unknown => readGeometryPhysicalVertices(geometry),
      /needs one source reference or null per render vertex/,
    );
  });
});
