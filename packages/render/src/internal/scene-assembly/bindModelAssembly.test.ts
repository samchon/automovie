import type { IAutoMovieModelFit } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { bindModelAssembly } from "./bindModelAssembly";

/** What is told of unit cubes in a row, each narrower than the last, by their places in units of `scale`. */
function told(places: readonly number[], scale: number, fits?: readonly IAutoMovieModelFit[]): string[] {
  const group: THREE.Group = new THREE.Group();
  const parts: Map<string, THREE.Object3D> = new Map();
  for (const [index, x] of places.entries()) {
    const part: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(
      scale, scale * (1 - 0.2 * index), scale * (1 - 0.2 * index),
    ));
    part.position.x = x * scale;
    group.add(part);
    parts.set(`cube-${index}`, part);
  }
  bindModelAssembly({ id: "row", ...(fits && { fits }) }, group, parts);
  return readDrawFaults(group).map(({ code, message }) => `${code}: ${message}`);
}

test("an overlap that no fit states is told at every size, and a shared face is not", (): void => {
  for (const scale of [0.001, 1, 100]) {
    assert.deepEqual(told([0, 1, 2], scale), [], `faces at ${scale}`);
    const [one, ...none] = told([0, 0.95, 5], scale);
    assert.match(one!, /^parts-overlap: The parts "cube-0" and "cube-1" of the model "row"/);
    assert.doesNotMatch(one!, /pairs of its parts/);
    assert.deepEqual(none, []);
    assert.match(told([0, 0.95, 1.9], scale)[0]!, /2 pairs of its parts do so/);
  }
});

test("a fit admits the depth it states between the parts it names", (): void => {
  const row: readonly number[] = [0, 0.95];
  const parts: readonly string[] = ["cube-0", "cube-1"];
  assert.deepEqual(told(row, 1, [{ parts, depth: 0.06 }]), []);
  assert.equal(told(row, 1, [{ parts, depth: 0.04 }]).length, 1);
  assert.equal(told(row, 1, [{ parts: ["cube-0", "cube-2"], depth: 0.06 }]).length, 1);
  // The deepest of several statements holds.
  assert.deepEqual(told(row, 1, [{ parts, depth: 0.06 }, { parts, depth: 0.01 }]), []);
});
