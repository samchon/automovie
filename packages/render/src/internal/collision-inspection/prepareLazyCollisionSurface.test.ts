import { AutoMovieGeometrySingleRounding } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";

function triangle(): ICollisionTopology {
  return {
    positions: new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3),
    triangles: Uint32Array.of(0, 1, 2),
    bounds: new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(1, 1, 0)),
    closed: false,
  };
}

function lift(topology: ICollisionTopology): (vertex: number, target: THREE.Vector3) => THREE.Vector3 {
  return (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
    target.fromBufferAttribute(topology.positions, vertex).add(new THREE.Vector3(0, 0, 2));
}

describe("prepareLazyCollisionSurface", (): void => {
  test("poses each vertex once on first read, with a fixed error, and memoizes the result", (): void => {
    const topology: ICollisionTopology = triangle();
    const budget: ICollisionSurfaceBudget = { posedVertices: 3 };
    const read = prepareLazyCollisionSurface(budget, topology, lift(topology), 0.01);
    assert.equal(budget.posedVertices, 3);
    const result = read();
    assert.ok(result.success);
    assert.deepEqual(
      result.surface.values.map((value: THREE.Vector3): number[] => value.toArray()),
      [
        [0, 0, 2],
        [1, 0, 2],
        [0, 1, 2],
      ],
    );
    // The posed surface adds the rounding of single precision at its largest coordinate, 2.
    assert.equal(result.surface.error, 0.01 + AutoMovieGeometrySingleRounding.reach(2));
    assert.equal(read(), result);
    assert.equal(budget.posedVertices, 0);
  });

  test("reads an error thunk only after the surface is admitted", (): void => {
    const topology: ICollisionTopology = triangle();
    let errorReads: number = 0;
    const thunk = (): number => {
      errorReads++;
      return 0.02;
    };
    const refused = prepareLazyCollisionSurface({ posedVertices: 2 }, topology, lift(topology), thunk);
    assert.deepEqual(refused(), { success: false, type: "budget" });
    assert.equal(errorReads, 0);
    const admitted = prepareLazyCollisionSurface({ posedVertices: 3 }, topology, lift(topology), thunk);
    const result = admitted();
    assert.ok(result.success);
    assert.equal(result.surface.error, 0.02 + AutoMovieGeometrySingleRounding.reach(2));
    assert.equal(errorReads, 1);
  });

  test("passes vertex labels through and skips the charge for a buffer already admitted", (): void => {
    const topology: ICollisionTopology = triangle();
    const budget: ICollisionSurfaceBudget = { posedVertices: 0 };
    const result = prepareLazyCollisionSurface(budget, topology, lift(topology), 0, (vertex: number): string => `joint${vertex}`, true)();
    assert.ok(result.success);
    assert.equal(result.surface.label?.(2), "joint2");
    assert.equal(budget.posedVertices, 0);
  });
});
