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
  test("restores witnesses and ordered findings after changing one pose buffer", () => {
    const bodies = prepare(sphere(1, 0), [sphere(1, 0)]);
    const pairs = [{ type: "apart", a: 0, b: 1, gap: 0 }] as const;
    const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 3, 0, 0, 0, 0, 0, 1);
    const read = AutoMoviePhysicsClearance.prepare({ bodies, pairs });
    const first = read(places);
    assert.ok(first.success);
    for (const x of [1, 2, 3]) {
      places[7] = x;
      const fresh = prepare(sphere(1, 0), [sphere(1, 0)]);
      const result = read(places);
      assert.ok(result.success);
      assert.equal(result.value[0]!.distance, x - 2);
      for (const near of [undefined, -1]) {
        const cold = AutoMoviePhysicsClearanceReading.read({
          bodies: fresh, pairs, places: places.slice(), near,
        });
        assert.deepEqual(read(places, near), cold);
        assert.deepEqual(AutoMoviePhysicsClearanceReading.read({ bodies, pairs, places, near }), cold);
      }
      assert.equal(first.value[0]!.distance, 1);
      if (x === 3) assert.deepEqual(result, first);
    }
  });

  test("empty and all-invalid lists preserve errors without a narrowphase workspace", () => {
    const bodies = prepare(sphere(1, 0), [sphere(1, 0)]);
    const places = new Float64Array(14);
    const Original = Float64Array;
    let allocations = 0;
    try {
      globalThis.Float64Array = new Proxy(Original, {
        construct(target, args) {
          ++allocations;
          return Reflect.construct(target, args);
        },
      });
      const read = AutoMoviePhysicsClearance.prepare({ bodies, pairs: [] });
      assert.deepEqual(read(places), { success: true, value: [] });
      const absent = read(places, -1, [0, 1]);
      assert.ok(!absent.success);
      assert.deepEqual(absent.value, [null, null]);
      assert.deepEqual(absent.errors.map(({ kind }) => kind), ["range", "reference", "reference"]);
      const direct = AutoMoviePhysicsClearanceReading.read({
        bodies, places, pairs: [{ type: "apart", a: 0, b: 5, gap: 0 }],
      });
      assert.ok(!direct.success);
      assert.deepEqual(direct.value, [null]);
      const broken = AutoMoviePhysicsClearance.prepare({
        bodies, pairs: [{ type: "apart", a: 0, b: 5, gap: 0 }],
      });
      assert.deepEqual(broken(places), direct);
      const repeated = broken(places, undefined, [0, 0]);
      assert.ok(!repeated.success);
      assert.deepEqual(repeated.value, [null, null]);
      assert.deepEqual(repeated.errors.map((error) => error.segments),
        [["pairs", 0, "b"], ["pairs", 1, "b"]]);
      assert.equal(allocations, 0);
    } finally {
      globalThis.Float64Array = Original;
    }
  });

  test.each([8, 16])("searches each distinct pair once among %i selected rows", (count) => {
    const bodies = prepare(sphere(0.5, 0), [sphere(0.5, 2 ** -54)]);
    const core = bodies.cores[1]![0]!;
    let visits = 0;
    const measured = {
      ...bodies,
      cores: [bodies.cores[0]!, [{ ...core, get radius() { ++visits; return core.radius; } }]],
    };
    const pairs = [
      { type: "apart", a: 0, b: 1, gap: 2 },
      { type: "apart", a: 1, b: 0, gap: 2 },
    ] as const;
    const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 1);
    const read = AutoMoviePhysicsClearance.prepare({ bodies: measured, pairs });
    for (const [x, start] of [[2, 0], [1, 1], [2, 0]] as const) {
      places[7] = x;
      const selection = Array.from({ length: count }, (_, i) => (start + i) % 2);
      visits = 0;
      const unique = read(places, 0, selection.slice(0, 2));
      assert.ok(unique.success && visits > 0);
      const cost = visits;
      visits = 0;
      const repeated = read(places, 0, selection);
      assert.ok(repeated.success);
      assert.equal(visits, cost);
      const first = repeated.value[0]!, again = repeated.value[2]!;
      assert.notEqual(first, again);
      assert.notEqual(first.normal, again.normal);
      assert.notEqual(first.pointA, again.pointA);
      assert.notEqual(first.pointB, again.pointB);
      if (x === 2) {
        assert.ok(first.projection && again.projection);
        assert.deepEqual(again.residual, { near: 2 ** -54, far: 2 ** -54 });
      }
      visits = 0;
      const reference = selection.map((i) => read(places, 0, [i]).value[0]);
      assert.equal(visits, cost * count / 2);
      assert.deepEqual(repeated.value, reference);
      visits = 0;
      const mixed = read(places, 0, [start, 7, 1 - start, start]);
      assert.ok(!mixed.success);
      assert.deepEqual(mixed.value, [unique.value[0], null, unique.value[1], unique.value[0]]);
      assert.deepEqual(mixed.errors.map((e) => e.segments), [["pairs", 1]]);
      assert.equal(visits, cost);
    }
  });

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

  test("prepared valid reader performs zero link/solid re-validation across repeated poses at N and 2N while preserving error controls", (): void => {
    for (const count of [8, 16]) {
      const preparedBodies = AutoMoviePhysicsClearancePreparing.prepare({
        links: Array.from({ length: count + 1 }, () => ({
          parent: -1,
          line: null,
          solids: [sphere(0.1, 0)],
        })),
      });
      assert.ok(preparedBodies.success);
      let linkReads: number = 0;
      const trackedBodies: AutoMoviePhysicsClearancePreparing.IPrepared = {
        ...preparedBodies.value,
        get links() {
          ++linkReads;
          return preparedBodies.value.links;
        },
      };
      const pairs = Array.from({ length: count }, (_, i) => ({
        type: "apart" as const,
        a: 0,
        b: i + 1,
        gap: 0.05,
      }));
      const read = AutoMoviePhysicsClearance.prepare({ bodies: trackedBodies, pairs });
      const setupLinkReads: number = linkReads;
      assert.ok(setupLinkReads > 0);

      for (const step of [0, 1, 2, 3]) {
        const places = new Float64Array(7 * (count + 1));
        places[6] = 1;
        for (let i: number = 1; i <= count; ++i) {
          const at: number = 7 * i;
          places[at] = 0.25 + 0.1 * i + 0.05 * step;
          places[at + 6] = 1;
        }
        const warmFull = read(places);
        const coldFull = AutoMoviePhysicsClearanceReading.read({
          bodies: preparedBodies.value,
          pairs,
          places,
        });
        assert.deepEqual(warmFull, coldFull);
        assert.ok(warmFull.success);

        const warmNear = read(places, 0.2);
        const coldNear = AutoMoviePhysicsClearanceReading.read({
          bodies: preparedBodies.value,
          pairs,
          places,
          near: 0.2,
        });
        assert.deepEqual(warmNear, coldNear);
        assert.ok(warmNear.success);
      }
      // Pre-validated prepared fast path reads bodies.links zero additional times across all 8 pose calls.
      assert.equal(linkReads, setupLinkReads);

      // Negative controls: near < 0, short places, and out-of-range selection keep exact findings.
      const shortPlaces = new Float64Array(7);
      shortPlaces[6] = 1;
      const shortRes = read(shortPlaces);
      assert.equal(shortRes.success, false);
      assert.deepEqual(shortRes, AutoMoviePhysicsClearanceReading.read({
        bodies: preparedBodies.value,
        pairs,
        places: shortPlaces,
      }));

      const fullPlaces = new Float64Array(7 * (count + 1));
      for (let i: number = 0; i <= count; ++i) fullPlaces[7 * i + 6] = 1;
      const negNear = read(fullPlaces, -0.1);
      assert.equal(negNear.success, false);
      assert.deepEqual(negNear, AutoMoviePhysicsClearanceReading.read({
        bodies: preparedBodies.value,
        pairs,
        places: fullPlaces,
        near: -0.1,
      }));

      const badSel = read(fullPlaces, undefined, [0, count + 5]);
      assert.equal(badSel.success, false);
      assert.equal(badSel.value.length, 2);
      assert.notEqual(badSel.value[0], null);
      assert.equal(badSel.value[1], null);

      // Valid in-range selection stays on the pre-validated fast path: 0 bodies.links re-reads
      // and 0 Set allocations, matching filtered full results.
      const beforeSelLinks: number = linkReads;
      const subset: readonly number[] = [count - 1, 0, count >> 1, 0];
      const OrigSet = globalThis.Set;
      let selSets: number = 0;
      (globalThis as { Set: typeof Set }).Set = new Proxy(OrigSet, {
        construct(target, argArray, newTarget) {
          ++selSets;
          return Reflect.construct(target, argArray, newTarget);
        },
      });
      let selRes: ReturnType<typeof read>;
      try {
        selRes = read(fullPlaces, 0.25, subset);
      } finally {
        (globalThis as { Set: typeof Set }).Set = OrigSet;
      }
      assert.equal(selRes.success, true);
      assert.equal(selSets, 0, `N=${count}: valid selection must not allocate a Set`);
      assert.equal(linkReads, beforeSelLinks, `N=${count}: valid selection must not re-read bodies.links`);
      const fullRef = read(fullPlaces, 0.25);
      assert.equal(fullRef.success, true);
      for (let i: number = 0; i < subset.length; ++i)
        assert.deepEqual(selRes.value[i], fullRef.value[subset[i]!]);

      // Negative and non-integer selection indices still fail cleanly on the slow path.
      const negSel = read(fullPlaces, undefined, [-1, 0.5]);
      assert.equal(negSel.success, false);
      assert.equal(negSel.value[0], null);
      assert.equal(negSel.value[1], null);
    }
  });
});
