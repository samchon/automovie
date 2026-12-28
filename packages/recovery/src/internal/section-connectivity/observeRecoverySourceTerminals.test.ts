import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoverySourceTerminal } from "../contracts";

import { prepareRecoveryMeshIncidence } from "../chart-topology/prepareRecoveryMeshIncidence";
import { observeRecoverySourceTerminals } from "./observeRecoverySourceTerminals";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

describe("observeRecoverySourceTerminals", (): void => {
  /** A closed right tetrahedron with outward faces; its apex (0, 0, 3) is the only distal vertex. */
  const vertices: AutoMovieVector3Tuple[] = [[0, 0, 0], [3, 0, 0], [0, 3, 0], [0, 0, 3]];
  const triangles: [number, number, number][] = [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]];
  const heights: number[] = vertices.map((p: AutoMovieVector3Tuple): number => p[2]);
  function observe(
    faces: [number, number, number][],
    coordinateMm: number,
    support: number[],
    direction?: "increasing" | "decreasing",
  ): IAutoMovieRecoverySourceTerminal[] {
    return requireRecoveryValue(observeRecoverySourceTerminals({
      prepared: prepareRecoveryMeshIncidence({ triangles: faces, exactCoordinateAliases: false }, vertices),
      heights,
      axis: [0, 0, 1],
      seeds: [{ coordinateMm, loopIndex: 0, curveName: "tip", faces: new Set(support), ...(direction && { direction }) }],
    }));
  }

  test("qualifies the apex as a single tip with its critical bracket", (): void => {
    const [terminal] = observe(triangles, 1, [1, 2, 3]);
    assert.ok(terminal !== undefined);
    assert.deepEqual(terminal.seed, { coordinateMm: 1, loopIndex: 0, curveName: "tip" });
    assert.deepEqual(terminal.extremum, { coordinateMm: 3, pointsMm: [[0, 0, 3]] });
    assert.equal(terminal.events.length, 1);
    const [event] = terminal.events;
    assert.deepEqual(
      [event.coordinateMm, event.lowerComponents, event.upperComponents, event.regular],
      [3, 1, 0, true],
    );
    // Half way from the apex to the loop at 1 mm, and as far beyond the apex.
    assert.deepEqual([event.beforeMm, event.afterMm], [2, 4]);
    assert.deepEqual(terminal.coordinatesMm, [2, 3, 4]);
    assert.equal(terminal.singleTipQualified, true);
    assert.deepEqual(terminal.diagnostics, []);
  });

  for (const count of [8, 16])
    test(`keeps ${count} terminal walks on their own components`, (): void => {
      const points: AutoMovieVector3Tuple[] = [];
      const faces: [number, number, number][] = [];
      const seeds = Array.from({ length: count }, (_, i) => {
        const base: number = points.length;
        for (const [x, y, z] of vertices) points.push([x + 4 * i, y, z]);
        for (const [a, b, c] of triangles) faces.push([a + base, b + base, c + base]);
        return {
          coordinateMm: 1, loopIndex: i, curveName: "tip",
          faces: new Set([base + 1, base + 2, base + 3]),
        };
      });
      let reads: number = 0;
      const levels = new Proxy(points.map((point) => point[2]), {
        get(target, key, receiver): unknown {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      const axis: AutoMovieVector3Tuple = [0, 0, 1];
      const source = {
        prepared: prepareRecoveryMeshIncidence({ triangles: faces, exactCoordinateAliases: false }, points),
        heights: levels,
        axis,
      };
      const [first] = requireRecoveryValue(observeRecoverySourceTerminals({
        ...source, seeds: seeds.slice(0, 1),
      }));
      const single: number = reads;
      reads = 0;
      const records = requireRecoveryValue(observeRecoverySourceTerminals({ ...source, seeds }));
      assert.deepEqual(records[0], first);
      assert.equal(records.length, count);
      for (const [i, record] of records.entries()) {
        assert.equal(record.singleTipQualified, true);
        assert.deepEqual(record.extremum?.pointsMm, [[4 * i, 0, 3]]);
        assert.deepEqual(record.coordinatesMm, [2, 3, 4]);
      }
      // Each additional walk touches just three distal faces and their corners.
      assert.ok(reads - single <= 32 * (count - 1), `${reads - single} extra height reads`);
    });

  /** The same solid upside down: its apex (0, 0, -3) is reached downward. */
  test("follows a loop toward lower heights to the same tip", (): void => {
    const [terminal] = requireRecoveryValue(observeRecoverySourceTerminals({
      prepared: prepareRecoveryMeshIncidence(
        { triangles: triangles.map(([a, b, c]) => [a, c, b]), exactCoordinateAliases: false },
        vertices.map(([x, y, z]): AutoMovieVector3Tuple => [x, y, -z]),
      ),
      heights: heights.map((height: number): number => 0 - height),
      axis: [0, 0, 1],
      seeds: [{ coordinateMm: -1, loopIndex: 0, curveName: "tip", direction: "decreasing", faces: new Set([1, 2, 3]) }],
    }));
    assert.ok(terminal !== undefined);
    assert.deepEqual(terminal.extremum, { coordinateMm: -3, pointsMm: [[0, 0, -3]] });
    const [event] = terminal.events;
    assert.deepEqual([event?.lowerComponents, event?.upperComponents, event?.regular], [0, 1, true]);
    assert.deepEqual(terminal.coordinatesMm, [-4, -3, -2]);
    assert.equal(terminal.singleTipQualified, true);
    assert.deepEqual(terminal.diagnostics, []);
  });

  /** Below the loop the solid ends in its flat face, whose three corners tie. */
  test("reports the flat lower end of a solid as no tip", (): void => {
    const [terminal] = observe(triangles, 1, [1, 2, 3], "decreasing");
    assert.equal(terminal?.extremum?.coordinateMm, 0);
    assert.equal(terminal?.extremum?.pointsMm.length, 3);
    assert.equal(terminal?.singleTipQualified, false);
  });

  test("keeps an open distal component unqualified and counts its boundary edges", (): void => {
    // Without face 3 the apex edges 1-3 and 2-3 each bound one face.
    const [terminal] = observe(triangles.slice(0, 3), 1, [1, 2]);
    assert.ok(terminal !== undefined);
    assert.equal(terminal.singleTipQualified, false);
    assert.ok(terminal.diagnostics.includes("Distal source component has 2 boundary or nonmanifold original edges"));
  });

  test("reports a seed at the source maximum and refuses a flat projection", (): void => {
    const [terminal] = observe(triangles, 3, [1, 2, 3]);
    assert.deepEqual(terminal?.diagnostics, ["Seed has no source projection strictly beyond its plane"]);
    assert.deepEqual(
      requireRecoveryValue(observeRecoverySourceTerminals({
        prepared: prepareRecoveryMeshIncidence({ triangles, exactCoordinateAliases: false }, vertices),
        heights,
        axis: [0, 0, 1],
        seeds: [],
      })),
      [],
    );
    const refused = observeRecoverySourceTerminals({
      prepared: prepareRecoveryMeshIncidence({ triangles, exactCoordinateAliases: false }, vertices),
      heights: [1, 1, 1, 1],
      axis: [0, 0, 1],
      seeds: [{ coordinateMm: 0, loopIndex: 0, curveName: "tip", faces: new Set([0]) }],
    });
    assert.equal(refused.success, false);
    assert.match(refused.errors[0]!.reason, /needs a source projection range/u);
    assert.equal(refused.value, null);
  });
});
