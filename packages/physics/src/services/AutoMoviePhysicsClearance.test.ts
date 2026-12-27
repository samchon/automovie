import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearance } from "./AutoMoviePhysicsClearance";
import { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceReading } from "./AutoMoviePhysicsClearanceReading";

function sphere(radius: number, x: number): IAutoMovieRigSolid {
  return {
    kind: "sphere", id: String(x), material: "stone", radius,
    transform: {
      position: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

function prepare(
  probe: IAutoMovieRigSolid,
  row: readonly IAutoMovieRigSolid[],
): AutoMoviePhysicsClearancePreparing.IPrepared {
  const result: ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepare> =
    AutoMoviePhysicsClearancePreparing.prepare({
      links: [[probe], row].map((solids) => ({ parent: -1, line: null, solids })),
    });
  assert.ok(result.success);
  assert.deepEqual(result.warnings ?? [], []);
  return result.value;
}

describe("prepared clearance", (): void => {
  test.each([-1, 0, 1])("keeps contact sign %i when both witnesses round to the same point", (sign: number): void => {
    for (const h of [1, 1 / 64]) {
      // Half a spacing at 3h/4 is a full spacing at h/4. The signed
      // clearance is representable even when both world points round to 3h/4.
      const step: number = h * Number.EPSILON / 4;
      const distance: number = sign * step;
      const bodies = prepare(sphere(3 * h / 4, 0), [sphere(h / 4 - distance, 0)]);
      const pairs = [
        { type: "apart", a: 0, b: 1, gap: 0 },
        { type: "apart", a: 1, b: 0, gap: 0 },
      ] as const;
      const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, h, 0, 0, 0, 0, 0, 1);
      const read: AutoMoviePhysicsClearance.Reader = AutoMoviePhysicsClearance.prepare({ bodies, pairs });
      const full = read(places);
      assert.ok(full.success);
      assert.deepEqual(full.warnings ?? [], []);
      assert.equal(full.value.length, 2);
      for (const [i, hit] of full.value.entries()) {
        assert.ok(hit.exact);
        assert.ok(hit.distance === distance);
        assert.equal(hit.normal.x, i === 0 ? 1 : -1);
        assert.ok(hit.normal.y === 0 && hit.normal.z === 0);
        for (const point of [hit.pointA, hit.pointB])
          assert.ok(point.x === 3 * h / 4 && point.y === 0 && point.z === 0);
      }
      // Each cutoff lies strictly above the true distance, including zero for penetration.
      assert.deepEqual(read(places, distance + step), full);
    }
  });

  test("screens individual solids as the allowed penetration and deepest contact change", (): void => {
    for (const count of [4, 8]) for (const h of [1, 1 / 64]) {
      const bodies = prepare(sphere(h, 0), Array.from({ length: count }, (_, i) => sphere(h, 3 * i * h)));
      const reads: number[] = Array<number>(count).fill(0);
      const cores: AutoMoviePhysicsClearancePreparing.IPrepared["cores"] = [
        bodies.cores[0]!,
        bodies.cores[1]!.map((core, i) => {
          assert.ok(core);
          return {
            ...core,
            get vertices(): Float64Array {
              ++reads[i]!;
              return core.vertices;
            },
          };
        }),
      ];
      const pairs = [
        { type: "apart", a: 0, b: 1, gap: -7 * h / 8 },
        { type: "apart", a: 0, b: 1, gap: 0 },
      ] as const;
      let gatherings: number = 0;
      const read: AutoMoviePhysicsClearance.Reader = AutoMoviePhysicsClearance.prepare({
        bodies: { ...bodies, get cores() { ++gatherings; return cores; } },
        pairs,
      });
      assert.ok(gatherings > 0);
      const initial: number = gatherings;
      // The first two spheres overlap the probe by 3h/4 and h/4.
      // Moving it by h/2 exchanges the two depths.
      for (const [x, pair, near, winner] of [
        [1.25, 0, 0, null],
        [1.25, 0, 0.25, 0],
        [1.75, 0, 0.25, 1],
        [1.25, 1, 0, 0],
        [1.25, 0, 0, null],
      ] as const) {
        const places: Float64Array = Float64Array.of(x * h, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
        reads.fill(0);
        const actual = read(places, near * h, [pair]);
        assert.equal(gatherings, initial);
        for (const [i, visits] of reads.entries()) {
          // At most one coordinate triplet of the winning sphere.
          if (i === winner) assert.ok(visits > 0 && visits <= 3);
          else assert.equal(visits, 0);
        }
        assert.deepEqual(actual, AutoMoviePhysicsClearanceReading.read({
          bodies, pairs: [pairs[pair]], places, near: near * h,
        }));
        assert.ok(actual.success);
        assert.deepEqual(actual.warnings ?? [], []);
        assert.equal(actual.value.length, 1);
        const hit: AutoMoviePhysicsClearanceReading.IReading = actual.value[0]!;
        if (winner === null) {
          assert.equal(hit.exact, false);
          assert.ok(hit.distance >= -7 * h / 8 && hit.distance <= -3 * h / 4);
        } else {
          assert.ok(hit.exact);
          assert.equal(hit.distance, -3 * h / 4);
          assert.equal(hit.normal.x, winner === 0 ? -1 : 1);
          assert.equal(hit.pointA.x, (winner === 0 ? 0.25 : 2.75) * h);
          assert.equal(hit.pointB.x, (winner === 0 ? 1 : 2) * h);
        }
      }
    }
  });
});
