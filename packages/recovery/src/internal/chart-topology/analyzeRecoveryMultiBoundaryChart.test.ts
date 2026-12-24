import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { analyzeRecoveryMultiBoundaryChart } from "./analyzeRecoveryMultiBoundaryChart";

describe("analyzeRecoveryMultiBoundaryChart", (): void => {
  /** A planar annulus with four equal radial edges and an area of 12 square millimetres. */
  const verticesMm: [number, number, number][] = [
    [-2, -2, 0], [2, -2, 0], [2, 2, 0], [-2, 2, 0],
    [-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0],
  ];
  const vertexKeys: string[] = [
    "outer-a", "outer-b", "outer-c", "outer-d",
    "inner-a", "inner-b", "inner-c", "inner-d",
  ];
  const triangles: [number, number, number][] = [
    [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5],
    [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7],
  ];

  test("resolves equal cuts by physical key and keeps one area-preserving boundary", (): void => {
    for (const order of [triangles, [...triangles].reverse()]) {
      const chart = analyzeRecoveryMultiBoundaryChart({
        verticesMm,
        vertexKeys,
        triangles: order,
        cycles: [[4, 7, 6, 5], [0, 1, 2, 3]],
      });
      // Two boundary cycles need one cut; its two ends are duplicated.
      assert.equal(chart.cutEdges, 1);
      assert.equal(chart.duplicatedFanVertices, 2);
      assert.equal(chart.sourceAreaDifferenceMm2, 0);
      assert.equal(chart.triangles.length, 8);
      assert.deepStrictEqual(
        chart.boundaryCycle.map((index: number): string => chart.vertexKeys[index]),
        [
          "inner-a",
          "outer-a", "outer-b", "outer-c", "outer-d",
          "outer-a",
          "inner-a", "inner-d", "inner-c", "inner-b",
        ],
      );
    }
  });

  test("ranks vertex keys with bounded structural reads across 8 vs 32-vertex annuli (#4834)", (): void => {
    function buildAnnulus(sides: number): {
      readonly keyReads: number;
      readonly cutEdges: number;
      readonly triangles: number;
    } {
      const verts: [number, number, number][] = [];
      const rawKeys: string[] = [];
      const outer: number[] = [];
      const inner: number[] = [];
      for (let i: number = 0; i < sides; ++i) {
        const angle: number = (2 * Math.PI * i) / sides;
        verts.push([2 * Math.cos(angle), 2 * Math.sin(angle), 0]);
        rawKeys.push(`outer-${String(i).padStart(2, "0")}`);
        outer.push(i);
      }
      for (let i: number = 0; i < sides; ++i) {
        const angle: number = (2 * Math.PI * i) / sides;
        verts.push([Math.cos(angle), Math.sin(angle), 0]);
        rawKeys.push(`inner-${String(i).padStart(2, "0")}`);
        inner.push(sides + i);
      }
      const tris: [number, number, number][] = [];
      for (let i: number = 0; i < sides; ++i) {
        const next: number = (i + 1) % sides;
        tris.push([outer[i]!, outer[next]!, inner[next]!]);
        tris.push([outer[i]!, inner[next]!, inner[i]!]);
      }
      let keyReads: number = 0;
      const trackedKeys: string[] = new Proxy(rawKeys, {
        get(target, prop, receiver): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++keyReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const chart = analyzeRecoveryMultiBoundaryChart({
        verticesMm: verts,
        vertexKeys: trackedKeys,
        triangles: tris,
        cycles: [[...inner].reverse(), outer],
      });
      return { keyReads, cutEdges: chart.cutEdges, triangles: chart.triangles.length };
    }
    const small = buildAnnulus(8);
    const large = buildAnnulus(64);
    assert.equal(small.cutEdges, 1);
    assert.equal(large.cutEdges, 1);
    assert.equal(small.triangles, 16);
    assert.equal(large.triangles, 128);
    // 8x vertices and 8x triangles: canonical ranking stays O(V log V) (well below 64x O(V^2)).
    assert.ok(
      large.keyReads <= 16 * small.keyReads,
      `keyReads grew from ${small.keyReads} to ${large.keyReads} for 8x annulus`,
    );
  });
});
