import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertOwnablePhysicalVertexMetadata } from "./assertOwnablePhysicalVertexMetadata";

describe("assertOwnablePhysicalVertexMetadata", (): void => {
  test("admits a geometry that carries no imported physical source", (): void => {
    assertOwnablePhysicalVertexMetadata(new THREE.BoxGeometry());
  });

  test("refuses a geometry whose user data or attributes carry imported physical metadata", (): void => {
    const tagged: THREE.BufferGeometry = new THREE.BufferGeometry();
    tagged.userData.automoviePhysicalVertices = [];
    const attributed: THREE.BufferGeometry = new THREE.BufferGeometry();
    attributed.setAttribute("_automovie_physical_source", new THREE.Float32BufferAttribute([0], 1));
    for (const geometry of [tagged, attributed])
      assert.throws(() => assertOwnablePhysicalVertexMetadata(geometry), /Imported physical source metadata is readonly\./);
  });
});
