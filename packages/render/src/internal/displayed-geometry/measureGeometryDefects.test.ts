import type { IAutoMovieMeshDefect } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureGeometryDefects } from "./measureGeometryDefects";

test("finds no defect on a closed box", () => {
  assert.deepEqual(measureGeometryDefects(new THREE.BoxGeometry(), "crate", null), []);
});

test("finds the three open edges of a lone triangle", () => {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  const defects: IAutoMovieMeshDefect[] = measureGeometryDefects(geometry, "leaf", null);
  assert.deepEqual(defects.map((defect: IAutoMovieMeshDefect): string => defect.kind), ["open", "open", "open"]);
});

test("names the mesh when its geometry cannot be measured", () => {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  geometry.setIndex([0, 1, 7]);
  assert.throws(() => measureGeometryDefects(geometry, "leaf", null), { message: /^Mesh "leaf" cannot be measured for defects: / });
});
