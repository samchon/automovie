import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";
import * as THREE from "three";

import { writeOwnedGeometryPhysicalVertices } from "./writeOwnedGeometryPhysicalVertices";

type Physical = NonNullable<IAutoMovieMesh["physicalVertices"]>;

function segment(): THREE.BufferGeometry {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0], 3));
  return geometry;
}

describe("writeOwnedGeometryPhysicalVertices", (): void => {
  test("stores a copy, so later edits of the input never reach the geometry", (): void => {
    const geometry: THREE.BufferGeometry = segment();
    const input: Physical = {
      sources: [{ domain: "edge", id: 0 }, { domain: "skin", id: 7, count: 2 }],
      vertices: [1, null],
    };
    writeOwnedGeometryPhysicalVertices(geometry, input);
    input.vertices[0] = null;
    input.sources[1]!.id = 9;
    input.sources.length = 1;
    assert.deepEqual(geometry.userData.automovieMeshPhysicalVertices, {
      sources: [{ domain: "edge", id: 0 }, { domain: "skin", id: 7, count: 2 }],
      vertices: [1, null],
    });
  });

  test("refuses a negative source identity", (): void => {
    assert.throws(
      (): void => writeOwnedGeometryPhysicalVertices(segment(), { sources: [{ domain: "edge", id: -1 }], vertices: [0, null] }),
      /^Error: Physical sources need nonnegative IDs\.$/,
    );
  });

  test("removes the key for undefined", (): void => {
    const geometry: THREE.BufferGeometry = segment();
    writeOwnedGeometryPhysicalVertices(geometry, { sources: [], vertices: [null, null] });
    writeOwnedGeometryPhysicalVertices(geometry, undefined);
    assert.equal("automovieMeshPhysicalVertices" in geometry.userData, false);
  });

  test("keeps the previous table when the new one is refused", (): void => {
    const geometry: THREE.BufferGeometry = segment();
    writeOwnedGeometryPhysicalVertices(geometry, { sources: [], vertices: [null, null] });
    assert.throws(
      (): void => writeOwnedGeometryPhysicalVertices(geometry, { sources: [], vertices: [null] }),
      /needs one source reference or null per render vertex/,
    );
    assert.deepEqual(geometry.userData.automovieMeshPhysicalVertices, { sources: [], vertices: [null, null] });
  });

  test("refuses imported storage, even for removal", (): void => {
    const geometry: THREE.BufferGeometry = segment();
    geometry.userData.automoviePhysicalVertices = { sources: [] };
    for (const metadata of [undefined, { sources: [], vertices: [null, null] }])
      assert.throws(
        (): void => writeOwnedGeometryPhysicalVertices(geometry, metadata),
        /^Error: Imported physical source metadata is readonly\.$/,
      );
    assert.equal("automovieMeshPhysicalVertices" in geometry.userData, false);
  });
});
