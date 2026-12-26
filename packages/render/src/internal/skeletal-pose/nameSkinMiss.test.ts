import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { nameSkinMiss } from "./nameSkinMiss";

test("names what a skin does not meet, and takes it back when it does", (): void => {
  const mesh: THREE.Mesh = new THREE.Mesh();
  mesh.name = "arm";
  nameSkinMiss(mesh, { load: 0.25, stretched: false, leaned: true, flat: 3 });
  assert.deepEqual(readDrawFaults(mesh).map(({ code, message }) => [code, message]), [[
    "skin-unmet",
    "The skin \"arm\" is drawn as near as it could be solved: 25.0 percent of the load of its shape is left over, " +
      "a triangle leans further than it may, the joints press 3 of its vertices flat.",
  ]]);
  nameSkinMiss(mesh, undefined);
  assert.deepEqual(readDrawFaults(mesh), []);
});

test("passes on what the fit of a garment found wrong", (): void => {
  const mesh: THREE.Mesh = new THREE.Mesh();
  mesh.name = "layer.shirt";
  nameSkinMiss(mesh, {
    load: 0, stretched: false, leaned: false, flat: 0, faults: ["The hem stands in the hip.", "The cuff is too tight."],
  });
  assert.deepEqual(readDrawFaults(mesh).map(({ message }) => message), [
    "The garment \"layer.shirt\" does not fit as it should: The hem stands in the hip. The cuff is too tight.",
  ]);
  nameSkinMiss(mesh, { load: 0, stretched: false, leaned: false, flat: 0, faults: [] });
  assert.deepEqual(readDrawFaults(mesh), []);
});
