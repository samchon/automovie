import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { buildTriangleRunHierarchy } from "./buildTriangleRunHierarchy";
import { meetsTriangleRun } from "./meetsTriangleRun";
import { readTriangleRunMasks } from "./readTriangleRunMasks";

/** Boxes of a small side in two clusters far apart, or in a mix of places. */
function boxes(count: number, place: (run: number) => [number, number, number]): Float64Array {
  return Float64Array.from(
    Array.from({ length: count }, (_, run) => {
      const [x, y, z] = place(run);
      return [x, y, z, x + 0.25, y + 0.25, z + 0.25];
    }).flat(),
  );
}

/** What one ray alone reads of each run. */
function alone(runs: Float64Array, rays: readonly THREE.Ray[]): number[] {
  return Array.from({ length: runs.length / 6 }, (_, run) =>
    rays.reduce(
      (mask, { origin, direction }, k) =>
        meetsTriangleRun(runs, 6 * run, origin.x, origin.y, origin.z, direction.x, direction.y, direction.z)
          ? mask | (1 << k)
          : mask,
      0,
    ),
  );
}

describe("readTriangleRunMasks", (): void => {
  test("marks for every run the rays that one ray alone would test it for", (): void => {
    // Runs spread on a skew lattice, and rays that diverge, run along an axis,
    // start inside a box, look away and graze an edge.
    const runs: Float64Array = boxes(23, (run) => [(run * 7) % 11, (run * 5) % 7, -((run * 3) % 13)]);
    const ray = (origin: number[], direction: number[]): THREE.Ray =>
      new THREE.Ray(
        new THREE.Vector3(...(origin as [number, number, number])),
        new THREE.Vector3(...(direction as [number, number, number])).normalize(),
      );
    const rays: THREE.Ray[] = [
      ray([0, 0, 5], [0, 0, -1]),
      ray([0.25, 0.25, 5], [0, 0, -1]),
      ray([7.1, 5.1, -0.9], [1, 0, 0]),
      ray([5, 3, 8], [0.3, -0.2, -1]),
      ray([5, 3, 8], [-0.4, 0.25, -1]),
      ray([5, 3, 8], [0, 0, 1]),
      ray([-3, -3, 3], [1, 1, -1]),
      ray([30, 30, -6], [-1, -1, 0]),
      ray([4, 2, 5], [0, 0, -1]),
    ];
    for (const count of [1, 2, 9, rays.length]) {
      const packet: THREE.Ray[] = rays.slice(0, count);
      assert.deepEqual(
        Array.from(readTriangleRunMasks(runs, buildTriangleRunHierarchy(runs), packet)),
        alone(runs, packet),
      );
    }
  });

  test("reads no run of a cluster that every ray misses", (): void => {
    const counted = (count: number): { nodes: number; leaves: number } => {
      // Half of the runs stand before the rays, and half far to the side of them.
      const runs: Float64Array = boxes(count, (run) =>
        run < count / 2 ? [0, 0, -run] : [1000, 0, -run],
      );
      const work = { nodes: 0, leaves: 0 };
      const counting = (values: Float64Array, key: "nodes" | "leaves"): Float64Array =>
        new Proxy(values, {
          get: (target, property): unknown => {
            if (typeof property === "string" && /^\d+$/u.test(property) && Number(property) % 6 === 0)
              ++work[key];
            return Reflect.get(target, property, target);
          },
        });
      const rays: THREE.Ray[] = [0.05, 0.1, 0.2].map(
        (x): THREE.Ray => new THREE.Ray(new THREE.Vector3(x, x, 5), new THREE.Vector3(0, 0, -1)),
      );
      const tree: Float64Array = buildTriangleRunHierarchy(runs);
      readTriangleRunMasks(counting(runs, "leaves"), counting(tree, "nodes"), rays);
      return work;
    };
    for (const count of [16, 32])
      assert.deepEqual(counted(count), {
        // The inner nodes of the near half, the root and the far half itself.
        nodes: 3 * (count / 2 - 1 + 2),
        leaves: 3 * (count / 2),
      });
  });

  test("keeps one mask word per run at 8 and 16 rays and marks only live runs", (): void => {
    const runs: Float64Array = boxes(32, (run) =>
      run < 16 ? [0, 0, -run] : [1000, 0, -run],
    );
    const tree: Float64Array = buildTriangleRunHierarchy(runs);
    for (const rayCount of [8, 16]) {
      const rays: THREE.Ray[] = Array.from(
        { length: rayCount },
        (_, k): THREE.Ray =>
          new THREE.Ray(
            new THREE.Vector3(0.05 + 0.001 * k, 0.05, 5),
            new THREE.Vector3(0, 0, -1),
          ),
      );
      const masks: Uint16Array = readTriangleRunMasks(runs, tree, rays);
      assert.equal(masks.length, 32);
      assert.equal(masks.byteLength, 32 * Uint16Array.BYTES_PER_ELEMENT);
      assert.equal(Array.from(masks).filter((mask) => mask !== 0).length, 16);
      const expected: number = (1 << rayCount) - 1;
      for (let run = 0; run < 16; ++run) assert.equal(masks[run], expected);
      for (let run = 16; run < 32; ++run) assert.equal(masks[run], 0);
    }
  });
});
