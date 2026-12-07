import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";
import * as THREE from "three";

import { triangleEntry } from "./triangleEntry";

test("bounds one triangle of the posed values and centres the entry", () => {
  const values: THREE.Vector3[] = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(4, 1, -2),
    new THREE.Vector3(1, 3, 2),
    new THREE.Vector3(-1, -1, -1),
  ];
  const triangles: Uint32Array = new Uint32Array([0, 1, 2, 3, 0, 1]);
  const entry: IAutoMovieSpatialQueryEntry = triangleEntry({ values, triangles }, 1);
  assert.deepEqual(entry, {
    ordinal: 1,
    low: [-1, -1, -2],
    high: [4, 1, 0],
    centre: [1.5, 0, -1],
  });
});
