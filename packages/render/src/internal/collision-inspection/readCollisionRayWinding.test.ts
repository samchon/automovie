import * as THREE from "three";

import { createCollisionShellGeometry } from "../../../../../tooling/test-runner/src/support/render/createCollisionShellGeometry";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IPosedSurface } from "./IPosedSurface";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";
import { readCollisionRayWinding } from "./readCollisionRayWinding";
import { readCollisionTopology } from "./readCollisionTopology";
import { readCrossingCollisionTriangles } from "./readCrossingCollisionTriangles";

describe("readCollisionRayWinding", (): void => {
  const inside: THREE.Vector3 = new THREE.Vector3(0.125, 0.25, 0.375);

  test("adds degrees from equally directed shells and cancels a reversed inner shell", (): void => {
    const nested: IPosedSurface = surface(false);
    const cavity: IPosedSurface = surface(true);
    prepareTriangles(nested);
    prepareTriangles(cavity);
    assert.equal(readCollisionRayWinding(nested, inside), 2);
    assert.equal(readCollisionRayWinding(cavity, inside), 0);
  });

  test("stays unprepared before the first triangle query", (): void => {
    const nested: IPosedSurface = surface(false);
    assert.equal(readCollisionRayWinding(nested, inside), undefined);
    prepareTriangles(nested);
    assert.equal(readCollisionRayWinding(nested, inside), 2);
  });

  test("defers when the ray crosses a shared diagonal or starts on a face", (): void => {
    const nested: IPosedSurface = surface(false);
    prepareTriangles(nested);
    for (const ambiguous of [
      new THREE.Vector3(0.125, 0.25, -0.25),
      new THREE.Vector3(1, 0.25, 0.375),
    ])
      assert.equal(readCollisionRayWinding(nested, ambiguous), undefined);
  });

  test("defers for an exact seam hidden by the rounded rest-topology closure", (): void => {
    const split: IPosedSurface = surface(false, true);
    prepareTriangles(split);
    assert.equal(readCollisionRayWinding(split, inside), undefined);
  });
});

function surface(
  reverseInner: boolean,
  separateSeam: boolean = false,
): IPosedSurface {
  const geometry: THREE.BufferGeometry = createCollisionShellGeometry(
    reverseInner,
    separateSeam,
  );
  const topology = readCollisionTopology(geometry);
  assert.ok(topology?.closed, "the fixture is admitted as closed in rest space");
  const posed = prepareLazyCollisionSurface(
    { posedVertices: topology.positions.count },
    topology,
    (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
      target.fromBufferAttribute(topology.positions, vertex),
  )();
  assert.ok(posed.success, "the fixture fits its posed-vertex allowance");
  return posed.surface;
}

function prepareTriangles(surface: IPosedSurface): void {
  readCrossingCollisionTriangles(
    surface,
    new THREE.Vector3(-4, 0.25, 0.375),
    new THREE.Vector3(4, 0.25, 0.375),
    0,
  );
}
