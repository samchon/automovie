import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import type { IAutoMovieRecoveryOrderedLineage } from "../contracts";

import { bindRecoverySavedFits } from "../section-connectivity/bindRecoverySavedFits";
import { traceRecoveryLevelRegions } from "./traceRecoveryLevelRegions";

describe("traceRecoveryLevelRegions", (): void => {
  const points: [number, number][] = [
    [0, 0], [4, 0], [4, 4], [0, 4],
    [1, 1], [3, 1], [3, 3], [1, 3],
    [8, 4], [8, 8], [4, 8],
  ];
  const at = (i: number): [number, number] => points[i]!;
  const loop = (...ring: number[]): [number, number][] =>
    ring.map((from: number, i: number): [number, number] => [from, ring[(i + 1) % ring.length]!]);

  test("reads the side a piece looks to from the sense of its border", (): void => {
    assert.deepEqual(
      traceRecoveryLevelRegions(loop(0, 1, 2, 3), at).map(({ upward, holes }) => [upward, holes]),
      [[true, []]],
    );
    assert.deepEqual(traceRecoveryLevelRegions(loop(3, 2, 1, 0), at).map(({ upward }) => upward), [false]);
  });

  test("gives a hole to the piece around it", (): void => {
    const [ring, ...others] = traceRecoveryLevelRegions([...loop(0, 1, 2, 3), ...loop(7, 6, 5, 4)], at);
    assert.equal(others.length, 0);
    assert.equal(ring!.holes.length, 1);
    assert.deepEqual([...ring!.holes[0]!].sort(), [4, 5, 6, 7]);
  });

  test("keeps two pieces apart that meet in one corner", (): void => {
    const pieces = traceRecoveryLevelRegions([...loop(0, 1, 2, 3), ...loop(2, 8, 9, 10)], at);
    assert.deepEqual(pieces.map(({ outer }) => outer.length), [4, 4]);
    assert.ok(pieces.every(({ upward }): boolean => upward));
  });

  test("finds nothing between lines that run back on themselves", (): void => {
    assert.deepEqual(traceRecoveryLevelRegions([[0, 1], [1, 0]], at), []);
  });

  test("Prepare level loop membership once and reject incompatible recovery frames early", (): void => {
    // MC6: Junction with N outgoing ways should compute turn angles once per candidate (not twice per comparison),
    // and nested/disjoint loops should prepare membership sets and bboxes once per loop.
    const starAtCounts: number[] = [];
    const atCounts: number[] = [];

    for (const count of [8, 16]) {
      // Star of `count` triangular petals meeting at the origin (0, 0).
      const coords: [number, number][] = [[0, 0]];
      const starEdges: [number, number][] = [];
      for (let i: number = 0; i < count; ++i) {
        const a0: number = (2 * Math.PI * i) / count;
        const a1: number = (2 * Math.PI * (i + 0.4)) / count;
        const p1: number = coords.length;
        coords.push([Math.cos(a0) * 10, Math.sin(a0) * 10]);
        const p2: number = coords.length;
        coords.push([Math.cos(a1) * 10, Math.sin(a1) * 10]);
        starEdges.push([0, p1], [p1, p2], [p2, 0]);
      }
      let starLookups: number = 0;
      const regions = traceRecoveryLevelRegions(starEdges, (idx) => {
        ++starLookups;
        return coords[idx]!;
      });
      starAtCounts.push(starLookups);
      assert.equal(regions.length, count);
      assert.ok(regions.every((r) => r.upward && r.holes.length === 0));

      // `count` disjoint outer squares + one nested hole-in-a-hole island.
      const nestCoords: [number, number][] = [];
      const nestEdges: [number, number][] = [];
      const addBox = (x0: number, y0: number, x1: number, y1: number, ccw: boolean): void => {
        const base: number = nestCoords.length;
        nestCoords.push([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
        const ring: number[] = ccw ? [base, base + 1, base + 2, base + 3] : [base + 3, base + 2, base + 1, base];
        for (let k: number = 0; k < 4; ++k) nestEdges.push([ring[k]!, ring[(k + 1) % 4]!]);
      };
      for (let i: number = 0; i < count; ++i) {
        const ox: number = i * 20;
        addBox(ox, 0, ox + 10, 10, true);
      }
      // Hole inside box 0, plus upward island inside that hole.
      addBox(1, 1, 9, 9, false);
      addBox(3, 3, 7, 7, true);
      let coordLookups: number = 0;
      const nested = traceRecoveryLevelRegions(nestEdges, (idx) => {
        ++coordLookups;
        return nestCoords[idx]!;
      });
      atCounts.push(coordLookups);
      // `count` outer boxes + 1 inner island = count + 1 upward regions; box 0 has 1 hole.
      assert.equal(nested.length, count + 1);
      assert.equal(nested.filter((r) => r.holes.length === 1).length, 1);
      assert.ok(nested.every((r) => r.upward));
    }

    // Old turn() called at() 6 times per candidate comparison (both sides) + repeated at() in contains();
    // hoisting incoming angle + retaining bestAngle + caching loop coords drops star lookups drastically.
    assert.ok(starAtCounts[0]! <= 100, `expected <= 100 star coord lookups at N=8, got ${starAtCounts[0]}`);
    assert.ok(starAtCounts[1]! <= 280, `expected <= 280 star coord lookups at N=16, got ${starAtCounts[1]}`);
    // Bounding-box rejection + cached coords keeps coord lookups linear in N for disjoint squares.
    assert.ok(atCounts[1]! <= atCounts[0]! * 2.5, `expected linear coord lookups, got ${atCounts}`);

    // MC7: bindRecoverySavedFits rejects an incompatible frame BEFORE preparing mesh incidence (0 vertex/triangle reads).
    let vertexReads: number = 0;
    let triangleReads: number = 0;
    const rawVertices: AutoMovieVector3Tuple[] = [
      [0, 0, 0],
      [3, 0, 0],
      [0, 3, 0],
      [0, 0, 3],
    ];
    const verticesMm = new Proxy(rawVertices, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++vertexReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const rawTriangles: [number, number, number][] = [
      [0, 2, 1],
      [0, 1, 3],
      [0, 3, 2],
      [1, 2, 3],
    ];
    const triangles = new Proxy(rawTriangles, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++triangleReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const badFrameInput: IAutoMovieRecoveryOrderedLineage.IInput = {
      name: "tet",
      sourceIdentity: "source",
      sourceSelectionIdentity: "selection",
      verticesMm,
      triangles,
      axis: [0, 0, 1],
      reference: [0, 1, 0],
      exactCoordinateAliases: true,
      originalTriangleIds: [0, 1, 2, 3],
      savedSections: [],
    };
    const wrongFrame = bindRecoverySavedFits(
      badFrameInput,
      {
        name: "cuts",
        sourceIdentity: "source",
        sourceSelectionIdentity: "selection",
        frame: {
          originMm: [0, 0, 0],
          n: [1, 0, 0],
          u: [0, 1, 0],
          v: [0, 0, 1],
        },
        sections: [],
      },
      [],
    );
    assert.equal(wrongFrame.success, false);
    assert.equal(wrongFrame.errors[0]?.path, "$input.cuts.frame");
    assert.equal(vertexReads, 0, `expected 0 vertex reads on refused frame, got ${vertexReads}`);
    assert.equal(triangleReads, 0, `expected 0 triangle reads on refused frame, got ${triangleReads}`);
  });
});
