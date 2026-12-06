import type { IAutoMovieMesh } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readPhysicalVertexMetadata } from "./readPhysicalVertexMetadata";

type Physical = NonNullable<IAutoMovieMesh["physicalVertices"]>;

describe("readPhysicalVertexMetadata", (): void => {
  test("reads no table from a geometry without either namespace", (): void => {
    assert.equal(readPhysicalVertexMetadata(new THREE.BufferGeometry()), undefined);
  });

  test("returns the generated table itself, without copying", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const table: Physical = { sources: [{ domain: "edge", id: 1 }], vertices: [0] };
    geometry.userData.automovieMeshPhysicalVertices = table;
    assert.equal(readPhysicalVertexMetadata(geometry), table);
  });

  test("decodes wire word pairs as low plus 65536 high, minus one, with zero as null", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const sources: Physical["sources"] = [{ domain: "edge", id: 1 }];
    geometry.userData.automoviePhysicalVertices = { sources };
    geometry.setAttribute(
      "_automovie_physical_source",
      new THREE.BufferAttribute(new Uint16Array([1, 0, 0, 0, 3, 1]), 2),
    );
    assert.deepEqual(readPhysicalVertexMetadata(geometry), {
      sources,
      vertices: [0, null, 65538],
    });
  });

  test("refuses an orphan attribute, mixed namespaces and a malformed wire attribute", (): void => {
    const orphan: THREE.BufferGeometry = new THREE.BufferGeometry();
    orphan.setAttribute("_automovie_physical_source", new THREE.BufferAttribute(new Uint16Array(2), 2));
    assert.throws((): unknown => readPhysicalVertexMetadata(orphan), /^Error: Orphan physical source attribute\.$/);

    const mixed: THREE.BufferGeometry = new THREE.BufferGeometry();
    mixed.userData.automovieMeshPhysicalVertices = { sources: [], vertices: [] };
    mixed.userData.automoviePhysicalVertices = { sources: [] };
    assert.throws((): unknown => readPhysicalVertexMetadata(mixed), /^Error: Conflicting physical source namespaces\.$/);

    const malformed: THREE.BufferAttribute[] = [
      new THREE.BufferAttribute(new Uint16Array(3), 3),
      new THREE.BufferAttribute(new Uint16Array(2), 2, true),
      new THREE.BufferAttribute(new Uint32Array(2), 2),
    ];
    for (const attribute of malformed) {
      const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
      geometry.userData.automoviePhysicalVertices = { sources: [] };
      geometry.setAttribute("_automovie_physical_source", attribute);
      assert.throws(
        (): unknown => readPhysicalVertexMetadata(geometry),
        /^Error: Malformed physical source wire namespace\.$/,
      );
    }
    const missing: THREE.BufferGeometry = new THREE.BufferGeometry();
    missing.userData.automoviePhysicalVertices = { sources: [] };
    assert.throws(
      (): unknown => readPhysicalVertexMetadata(missing),
      /^Error: Malformed physical source wire namespace\.$/,
    );
  });
});
