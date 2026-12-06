import type { IAutoMovieSoftBodySurface } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fillSoftBodyGeometry } from "./fillSoftBodyGeometry";

const surface: IAutoMovieSoftBodySurface = {
  domain: "cloth-panel",
  step: 0,
  mesh: {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    normals: null,
    uvs: null,
    indices: [0, 1, 2],
    skin: null,
  },
  bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 0 } },
};

describe("fillSoftBodyGeometry", (): void => {
  test("fills position, empty normal and uv attributes, the mesh's index and the bounding sphere", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    fillSoftBodyGeometry(geometry, surface);
    assert.equal(geometry.getAttribute("position").count, 3);
    assert.equal(geometry.getAttribute("normal").count, 0);
    assert.equal(geometry.getAttribute("uv").count, 0);
    assert.deepEqual([...geometry.getIndex()!.array], [0, 1, 2]);
    assert.equal(geometry.boundingSphere?.radius, Math.sqrt(2) / 2);
    geometry.dispose();
  });

  test("uses a caller's index attribute in place of the mesh's", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const index: THREE.BufferAttribute = new THREE.Uint32BufferAttribute([2, 1, 0], 1);
    fillSoftBodyGeometry(geometry, surface, index);
    assert.equal(geometry.getIndex(), index);
    geometry.dispose();
  });
});
