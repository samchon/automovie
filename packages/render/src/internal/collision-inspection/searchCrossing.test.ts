import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { CollisionWitnessOutcome } from "./CollisionWitnessOutcome";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IPosedSurface } from "./IPosedSurface";
import { poseSurface } from "./poseSurface";
import { readCollisionTopology } from "./readCollisionTopology";
import { searchCrossing } from "./searchCrossing";

describe("searchCrossing", (): void => {
  function pose(geometry: THREE.BufferGeometry, world: THREE.Matrix4 = new THREE.Matrix4()): IPosedSurface {
    const topology: ICollisionTopology = readCollisionTopology(geometry)!;
    return poseSurface(
      topology,
      (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
        target.fromBufferAttribute(topology.positions, vertex).applyMatrix4(world),
      0,
      undefined,
    );
  }
  function search(first: IPosedSurface, second: IPosedSurface, allowed: number = 0): CollisionWitnessOutcome {
    return searchCrossing({
      first: { id: "first", surface: first },
      second: { id: "second", surface: second },
      allowance: (): number => allowed,
      budget: { comparisons: null, surfaceTriangles: null },
    });
  }
  /** A level floor of 4 m, in one square or in many. */
  function floor(squares: number): IPosedSurface {
    return pose(new THREE.PlaneGeometry(4, 4, squares, squares), new THREE.Matrix4().makeRotationX(-Math.PI / 2));
  }
  /** A ball of 0.1 m whose lowest point lies at a height. */
  function ball(low: number): IPosedSurface {
    return pose(new THREE.SphereGeometry(0.1, 64, 33), new THREE.Matrix4().makeTranslation(0.013, low + 0.1, 0.017));
  }

  test("measures how far a ball sinks through a sheet, however the sheet is divided", (): void => {
    for (const squares of [1, 40]) {
      const outcome: CollisionWitnessOutcome = search(ball(-0.01), floor(squares));
      assert.ok(outcome.success && outcome.type === "witness");
      assert.ok(Math.abs(outcome.separation + 0.01) < 1e-6, `${outcome.separation}`);
      assert.ok(Math.abs(outcome.point.y + 0.01) < 1e-6);
      // The cut of a sphere 0.01 m above its lowest point has a radius of 0.0436 m.
      assert.ok(Math.abs(outcome.cut! - 2 * Math.PI * Math.sqrt((0.1 * 0.1) - (0.09 * 0.09))) < 0.005, `${outcome.cut}`);
    }
  });

  test("clears a ball that touches or hovers, and one inside its allowance", (): void => {
    for (const [low, allowed] of [[0, 0], [0.01, 0], [-0.01, 0.02]] as const)
      assert.deepEqual(search(ball(low), floor(8), allowed), { success: true, type: "clear" });
    assert.equal((search(ball(-0.03), floor(8), 0.02) as { type: string }).type, "witness");
  });

  test("measures two sheets that cross by the shorter side", (): void => {
    // An upright sheet that goes 0.2 m below the floor and 0.8 m above it.
    const wall: IPosedSurface = pose(new THREE.PlaneGeometry(1, 1, 5, 5), new THREE.Matrix4().makeTranslation(0, 0.3, 0.05));
    const outcome: CollisionWitnessOutcome = search(wall, floor(7));
    assert.ok(outcome.success && outcome.type === "witness");
    assert.ok(Math.abs(outcome.separation + 0.2) < 1e-6);
    assert.ok(Math.abs(outcome.cut! - 1) < 1e-6, `${outcome.cut}`);
  });

  test("clears two sheets a millimetre apart, and finds them when a gap is asked for", (): void => {
    const above: IPosedSurface = pose(
      new THREE.PlaneGeometry(1, 1),
      new THREE.Matrix4().makeTranslation(0, 0.001, 0).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)),
    );
    assert.deepEqual(search(above, floor(1)), { success: true, type: "clear" });
    assert.equal((search(above, floor(1), -0.002) as { type: string }).type, "witness");
  });

  test("says that the work ran out", (): void => {
    assert.deepEqual(
      searchCrossing({
        first: { id: "first", surface: ball(-0.01) },
        second: { id: "second", surface: floor(1) },
        allowance: (): number => 0,
        budget: { comparisons: 3, surfaceTriangles: null },
      }),
      { success: false, type: "budget" },
    );
  });
});
