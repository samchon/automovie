import { AutoMovieGeometryMath, AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { garmentProbe } from "./garmentProbe";
import { prepareGarmentDistance } from "./prepareGarmentDistance";

describe("prepareGarmentDistance closed/open surface queries, touch threshold, and Float64 vs number[]", (): void => {
  test("touching fans with independent indices keep each face normal", () => {
    const surface = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1],
      indices: [0, 1, 2, 3, 4, 5],
      incidence: "indices" as const,
    };
    const read = prepareGarmentDistance(surface, true);
    for (const [point, axis] of [[[0.25, 0.25, 0], 2], [[-0.25, 0, 0.25], 1]] as const) {
      const hit = read(point);
      assert.ok(Math.abs(hit.gap) <= Number.EPSILON);
      assert.ok(Math.abs(hit.normal[axis] - 1) <= Number.EPSILON);
    }
  });

  /** Closed unit cube spanning [-1, 1]^3 with outward normals. */
  function closedUnitBox() {
    const positions: number[] = [
      -1, -1, -1,
      1, -1, -1,
      1, 1, -1,
      -1, 1, -1,
      -1, -1, 1,
      1, -1, 1,
      1, 1, 1,
      -1, 1, 1,
    ];
    const indices: number[] = [
      // +Z (z = 1)
      4, 5, 6, 4, 6, 7,
      // -Z (z = -1)
      0, 2, 1, 0, 3, 2,
      // +X (x = 1)
      1, 2, 6, 1, 6, 5,
      // -X (x = -1)
      0, 4, 7, 0, 7, 3,
      // +Y (y = 1)
      3, 7, 6, 3, 6, 2,
      // -Y (y = -1)
      0, 1, 5, 0, 5, 4,
    ];
    return { positions, indices };
  }

  /** Open single-sided square lying on z = 0 with +Z normal. */
  function openPlane(zOffset: number = 0) {
    return {
      positions: [
        -1, -1, zOffset,
        1, -1, zOffset,
        1, 1, zOffset,
        -1, 1, zOffset,
      ],
      indices: [0, 1, 2, 0, 2, 3],
    };
  }

  test("only the first resolved inward reading needs the corners again", (): void => {
    const box = closedUnitBox();
    let reads: number = 0;
    const first: number = box.positions[0]!;
    Object.defineProperty(box.positions, 0, { get: () => { ++reads; return first; } });
    const nearest = prepareGarmentDistance(box, false);
    const afterSign: number = reads;
    assert.ok(afterSign > 0);
    assert.equal(nearest([0, 0, 2]).gap, 1);
    const at = nearest[garmentProbe]!([0, 0, 0.75]);
    assert.equal(at.signedDistance, -0.25);
    assert.equal(reads, afterSign);
    assert.equal(at.resolveGap(), -0.25);
    const afterWinding: number = reads;
    assert.ok(afterWinding > afterSign);
    assert.equal(at.resolveOut()[2], 1);
    assert.equal(nearest([0, 0, 0.5]).gap, -0.5);
    assert.equal(nearest([0, 0, 2]).gap, 1);
    assert.equal(reads, afterWinding);
  });

  test("the side of a closed surface is told without the sums of its solid angles, which an open one needs", (): void => {
    /** A drum of 64 sides, more triangles than are summed one by one. An open one has no lid. */
    const drum = (isOpen: boolean): { positions: number[]; indices: number[] } => {
      const sides: number = 64;
      const positions: number[] = [0, -1, 0, 0, 1, 0];
      const indices: number[] = [];
      for (let side: number = 0; side < sides; ++side) {
        const angle: number = (2 * Math.PI * side) / sides;
        const [x, z] = [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
        positions.push(x, -1, z, x, 1, z);
        const [low, next] = [2 + 2 * side, 2 + 2 * ((side + 1) % sides)];
        indices.push(low, low + 1, next, next, low + 1, next + 1, 0, low, next);
        if (!isOpen) indices.push(1, next + 1, low + 1);
      }
      return { positions, indices };
    };
    /** Count reads of vertex coordinates directly on a plain positions array. */
    const withReadCounter = (
      raw: readonly number[],
    ): { readonly positions: number[]; readonly count: () => number; readonly reset: () => void } => {
      let reads: number = 0;
      const positions: number[] = new Array<number>(raw.length);
      for (let i: number = 0; i < raw.length; ++i) {
        const value: number = raw[i]!;
        Object.defineProperty(positions, i, {
          enumerable: true,
          get: () => {
            ++reads;
            return value;
          },
        });
      }
      return {
        positions,
        count: () => reads,
        reset: () => {
          reads = 0;
        },
      };
    };
    /** Measure total Float64Array elements allocated during `run`, restoring the global constructor. */
    const measureFloat64Allocations = <T>(run: () => T): { readonly value: T; readonly floats: number } => {
      const OriginalFloat64 = globalThis.Float64Array;
      let floats: number = 0;
      globalThis.Float64Array = new Proxy(OriginalFloat64, {
        construct(target, args, newTarget) {
          const built = Reflect.construct(target, args, newTarget) as Float64Array;
          floats += built.length;
          return built;
        },
      });
      try {
        return { value: run(), floats };
      } finally {
        globalThis.Float64Array = OriginalFloat64;
      }
    };
    const probes: readonly (readonly [number, number, number])[] = [[0, 0, 0.9], [0.3, -0.8, 0.2], [0, 1.2, 0], [1.1, 0, 0.2], [0, 0.5, -0.5]];
    for (const isOpen of [false, true]) {
      const surface = drum(isOpen);
      const { createMeshWindingQuery } = AutoMovieGeometryMeshInspectionOperations;
      const counter = withReadCounter(surface.positions);
      const mesh = {
        positions: counter.positions, indices: Uint32Array.from(surface.indices), normals: null, uvs: null, skin: null,
      } as unknown as IAutoMovieMesh;
      counter.reset();
      const { floats: classifyFloats } = measureFloat64Allocations(() => {
        const classify = createMeshWindingQuery(mesh, true);
        classify([1, 0, 0]);
      });
      const classifyReads: number = counter.count();
      counter.reset();
      const { value: sums, floats: fullFloats } = measureFloat64Allocations(() => {
        const query = createMeshWindingQuery(mesh);
        query([1, 0, 0]);
        return query;
      });
      const fullReads: number = counter.count();
      // Both classify and full solid-angle queries read mesh.positions once during setup (ensureFwn
      // builds from snapshotted triangles). On a closed surface query [1, 0, 0], classify skips FWN
      // while full sums lazily builds FWN; on an open shell both build FWN.
      assert.equal(classifyReads, fullReads);
      if (isOpen) {
        assert.equal(classifyFloats, fullFloats);
      } else {
        assert.ok(classifyFloats < fullFloats, `${classifyFloats} Float64 elements instead of ${fullFloats}`);
        // Closed interior full-winding queries also retain the ray-crossing fast path without FWN.
        const { floats: interiorFullFloats } = measureFloat64Allocations(() => {
          const interiorQuery = createMeshWindingQuery(mesh);
          interiorQuery([0, 0, 0.9]);
        });
        assert.equal(interiorFullFloats, classifyFloats);
      }

      const tracked = withReadCounter(surface.positions);
      const read = prepareGarmentDistance({ positions: tracked.positions, indices: surface.indices }, isOpen)[garmentProbe]!;
      const inward = probes.map((probe) => read(probe)).find(({ signedDistance }) => signedDistance < 0)!;
      tracked.reset();
      const { floats: resolveFloats } = measureFloat64Allocations(() => inward.resolveGap());
      const resolveReads: number = tracked.count();
      assert.equal(resolveReads, classifyReads, `resolveGap reads ${resolveReads} must match classify-only winding ${classifyReads}`);
      assert.equal(resolveFloats, classifyFloats, `resolveGap Float64 allocations ${resolveFloats} must match classify-only winding ${classifyFloats}`);

      // Post-construction mutation isolation: overwriting caller positions after construction
      // (before lazy ensureFwn on isolatedSums at [1, 0, 0] and subsequent probes on isolatedRead)
      // must not alter surface solid-angle or interior/exterior answers.
      const mutablePositions: number[] = surface.positions.slice();
      const mutableMesh = {
        positions: mutablePositions, indices: Uint32Array.from(surface.indices), normals: null, uvs: null, skin: null,
      } as unknown as IAutoMovieMesh;
      const isolatedSums = createMeshWindingQuery(mutableMesh);
      const isolatedRead = prepareGarmentDistance({ positions: mutablePositions, indices: surface.indices }, isOpen)[garmentProbe]!;
      const isolatedInward = probes.map((probe) => isolatedRead(probe)).find(({ signedDistance }) => signedDistance < 0)!;
      isolatedInward.resolveGap();
      mutablePositions.fill(1e6);
      const refSurface = sums([1, 0, 0]);
      const isolatedSurface = isolatedSums([1, 0, 0]);
      assert.equal(isolatedSurface.surface, refSurface.surface);
      assert.equal(isolatedSurface.inside, refSurface.inside);
      assert.equal(isolatedSurface.winding, refSurface.winding);
      for (const probe of probes) {
        const at = read(probe);
        const isolatedAt = isolatedRead(probe);
        assert.equal(isolatedSums(probe).inside, sums(probe).inside);
        assert.equal(at.resolveGap() < 0, at.signedDistance < 0 && sums(probe).inside);
        assert.equal(isolatedAt.resolveGap() < 0, at.resolveGap() < 0);
      }
    }
  });

  test("returns exact signed gaps (-0.1, 0, +0.1), unit outward +Z, at + gap*out === point above TOUCH, and finite normal at/below 1e-6", (): void => {
    const query = prepareGarmentDistance(closedUnitBox(), false);

    // Inside at z = 0.9 -> gap = -0.1, outward normal = +Z, at + gap*out === point.
    const inside = query([0, 0, 0.9]);
    assert.ok(Math.abs(inside.gap - -0.1) < 1e-6, `inside gap=${inside.gap}`);
    assert.ok(Math.abs(inside.out[2]! - 1) < 1e-6 && AutoMovieGeometryMath.hypot(inside.out[0]!, inside.out[1]!) < 1e-6);
    for (let k: number = 0; k < 3; ++k)
      assert.ok(Math.abs(inside.at[k]! + inside.gap * inside.out[k]! - [0, 0, 0.9][k]!) < 1e-6);

    // On surface at z = 1.0 (distance <= TOUCH = 1e-6) -> gap = 0, out equals finite unit normal +Z.
    const onSurf = query([0, 0, 1.0]);
    assert.ok(Math.abs(onSurf.gap) < 1e-6);
    assert.deepEqual(onSurf.out, onSurf.normal);
    assert.ok(Math.abs(onSurf.out[2]! - 1) < 1e-6);
    for (let k: number = 0; k < 3; ++k) assert.ok(Number.isFinite(onSurf.out[k]!));

    // Sub-TOUCH offset (5e-7) also falls back cleanly to surface normal without NaN/amplification.
    const subTouch = query([0, 0, 1 + 5e-7]);
    assert.deepEqual(subTouch.out, subTouch.normal);
    for (let k: number = 0; k < 3; ++k) assert.ok(Number.isFinite(subTouch.out[k]!));

    // Outside at z = 1.1 -> gap = +0.1, outward normal = +Z, at + gap*out === point.
    const outside = query([0, 0, 1.1]);
    assert.ok(Math.abs(outside.gap - 0.1) < 1e-6, `outside gap=${outside.gap}`);
    assert.ok(Math.abs(outside.out[2]! - 1) < 1e-6);
    for (let k: number = 0; k < 3; ++k)
      assert.ok(Math.abs(outside.at[k]! + outside.gap * outside.out[k]! - [0, 0, 1.1][k]!) < 1e-6);

    // Repeated query order independence: querying outside -> inside -> outside matches initial results.
    const insideAgain = query([0, 0, 0.9]);
    assert.equal(insideAgain.gap, inside.gap);
    assert.deepEqual(insideAgain.out, inside.out);
  });

  test("returns nonnegative gaps on both sides of an open oriented plane and handles Float64Array vs number[] inputs", (): void => {
    const plane = openPlane(0);
    const openQuery = prepareGarmentDistance(plane, true);
    const above = openQuery([0, 0, 0.2]);
    const below = openQuery([0, 0, -0.2]);
    assert.ok(Math.abs(above.gap - 0.2) < 1e-6, `above gap=${above.gap}`);
    assert.ok(Math.abs(below.gap - 0.2) < 1e-6, `below gap=${below.gap} must be nonnegative without enclosure`);

    // Open plane rejected by closed signed-mesh query; opposing signed-nearest (< 0) and winding (inside=false) stays nonnegative.
    assert.throws(() => prepareGarmentDistance(plane, false));
    const opposing = openQuery[garmentProbe]!([0, 0, -0.2]);
    assert.ok(Math.abs(opposing.signedDistance + 0.2) < 1e-12);
    assert.ok(Math.abs(opposing.resolveGap() - 0.2) < 1e-12);
    assert.deepEqual(opposing.resolveOut(), below.out);

    // Float64Array vs number[] precision: box top z = 1 + 2^-25, query at z = 1 + 2^-26 must yield exact -2^-26 for both.
    const boxHi = closedUnitBox();
    // 2^-26, written as a quotient of whole numbers.
    const half: number = 1 / 67_108_864;
    const topZ: number = 1 + 2 * half;
    for (let i: number = 2; i < boxHi.positions.length; i += 3)
      if (boxHi.positions[i]! > 0) boxHi.positions[i] = topZ;
    const qHiArr = prepareGarmentDistance(boxHi, false);
    const qHiF64 = prepareGarmentDistance(
      { positions: Float64Array.from(boxHi.positions), indices: Uint32Array.from(boxHi.indices) },
      false,
    );
    const probe: readonly [number, number, number] = [0, 0, 1 + half];
    const rHiArr = qHiArr(probe);
    const rHiF64 = qHiF64(probe);
    assert.ok(Math.abs(rHiArr.gap + half) < 1e-12, `arr gap=${rHiArr.gap}`);
    assert.ok(Math.abs(rHiF64.gap + half) < 1e-12, `f64 gap=${rHiF64.gap}`);
  });
});
