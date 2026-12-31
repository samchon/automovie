import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryObservationChart,
  IAutoMovieRecoveryObservationChartSeed,
  IAutoMovieRecoveryObservationTransport,
} from "../contracts";

import { transportRecoveryChart } from "./transportRecoveryChart";

describe("transportRecoveryChart", (): void => {
  /** A 4 mm square seed: its arc-length phase puts a, b, c and d at 0, 1/4, 1/2 and 3/4. */
  const seed: IAutoMovieRecoveryObservationChartSeed = {
    pointsMm: [[0, 0, 0], [4, 0, 0], [4, 4, 0], [0, 4, 0]],
    anchorIds: ["a", "b", "c", "d"],
  };
  function chart(
    pointsMm: IAutoMovieRecoveryObservationChart["pointsMm"],
    anchorIds: IAutoMovieRecoveryObservationChart["anchorIds"],
    corners: number[] = [0, 1, 2, 3],
  ): IAutoMovieRecoveryObservationChart {
    return { name: "loop", pointsMm, anchorIds, corners, schedule: [] };
  }
  function transported(
    result: IAutoMovieRecoveryObservationTransport,
  ): IAutoMovieRecoveryObservationTransport.IValue {
    assert.ok(result.success, result.success ? "" : result.errors.map(({ reason }) => reason).join("; "));
    assert.ok(result.value !== null);
    return result.value;
  }
  function refusal(result: IAutoMovieRecoveryObservationTransport): string {
    assert.ok(!result.success);
    assert.equal(result.value, null);
    return result.errors[0]!.reason;
  }

  test("Avoid unused chart fallback work and index stable photo surfaces once", () => {
    const counts = [8, 16].map((n) => {
      let reads = 0;
      const ring = Array.from({ length: n }, (_, i) =>
        [Math.cos(2 * Math.PI * i / n), Math.sin(2 * Math.PI * i / n), 0] as const);
      const anchorIds = ring.map((_, i) => String(i));
      const previous = {
        anchorIds, phase: Array.from({ length: n + 1 }, (_, i) => i / n),
        pointsMm: new Proxy(ring, {
          get(target, key, receiver) {
            if (key === "0") ++reads;
            return Reflect.get(target, key, receiver);
          },
        }),
      };
      const anchored = transported(transportRecoveryChart(previous, chart(ring, anchorIds)));
      assert.deepEqual(anchored.row.pointsMm, ring);
      const anchoredReads = reads;
      const reversed = ring.slice().reverse();
      const unmarked = transported(transportRecoveryChart(previous, chart(reversed, ring.map(() => null))));
      assert.deepEqual(unmarked.row.pointsMm, ring);
      return anchoredReads;
    });
    assert.deepEqual(counts, [0, 0]);
  });

  test("carries anchor phases onto an 8 mm square and interpolates a free point by arc length", (): void => {
    const result = transported(
      transportRecoveryChart(
        seed,
        chart([[0, 0, 0], [4, 0, 0], [8, 0, 0], [8, 8, 0], [0, 8, 0]], ["a", null, "b", "c", "d"], [0, 2, 3, 4])),
    );
    // The free point sits halfway along a-b, so halfway between phases 0 and 1/4.
    assert.deepEqual(result.row.phase, [0, 1 / 8, 1 / 4, 1 / 2, 3 / 4, 1]);
    assert.deepEqual([result.direction, result.virtualSeam, result.originalPointsRetained], [1, false, true]);
    assert.deepEqual(result.row.corners, [0, 2, 3, 4]);
    assert.deepEqual(result.row.schedule, [0]);
    // A corner turns from the incoming edge d-a to the outgoing edge a-b; the free point is straight.
    assert.deepEqual(result.row.tangents[0], { out: [1, 0, 0], incoming: [-0, 1, -0] });
    assert.deepEqual(result.row.tangents[1], { out: [1, 0, 0], incoming: [-1, -0, -0] });
    assert.deepEqual(
      result.persistentAnchors.map((anchor) => [anchor.id, anchor.phase, anchor.currentIndex]),
      [["a", 0, 0], ["b", 1 / 4, 2], ["c", 1 / 2, 3], ["d", 3 / 4, 4]],
    );
  });

  test("walks a reversed current cycle backwards", (): void => {
    const result = transported(
      transportRecoveryChart(seed, chart([[0, 0, 0], [0, 8, 0], [8, 8, 0], [8, 0, 0]], ["a", "d", "c", "b"])),
    );
    assert.equal(result.direction, -1);
    assert.deepEqual(result.row.anchorIds, ["a", "b", "c", "d"]);
    assert.deepEqual(result.row.pointsMm, [[0, 0, 0], [8, 0, 0], [8, 8, 0], [0, 8, 0]]);
  });

  test("inserts the canonical seam inside an edge when no anchor carries phase zero", (): void => {
    // The seed starts at the unanchored midpoint of a-b, so a sits at phase 7/8 and b at 1/8.
    const shifted: IAutoMovieRecoveryObservationChartSeed = {
      pointsMm: [[2, 0, 0], [4, 0, 0], [4, 4, 0], [0, 4, 0], [0, 0, 0]],
      anchorIds: [null, "b", "c", "d", "a"],
    };
    const result = transported(transportRecoveryChart(shifted, chart(seed.pointsMm, ["a", "b", "c", "d"])));
    assert.equal(result.virtualSeam, true);
    assert.deepEqual(result.row.phase, [0, 1 / 8, 3 / 8, 5 / 8, 7 / 8, 1]);
    assert.deepEqual([result.row.pointsMm[0], result.row.anchorIds[0]], [[2, 0, 0], null]);
    assert.deepEqual(result.provenance[0], { kind: "observed-PL-interior", sourceEdge: [0, 1], fraction: 1 / 2 });
    assert.equal(result.originalPointsRetained, true);
  });

  test("finds the direction by distance when fewer than three marks tell it", (): void => {
    // The same square walked the other way: every mark that is left keeps its phase.
    const reversed = chart([[0, 0, 0], [0, 4, 0], [4, 4, 0], [4, 0, 0]], [null, null, null, null]);
    for (const anchorIds of [[null, null, null, null], ["a", null, null, null], ["a", null, "c", null]]) {
      const result = transported(transportRecoveryChart(seed, { ...reversed, anchorIds }));
      assert.equal(result.direction, -1);
      assert.deepEqual(result.row.phase, [0, 1 / 4, 1 / 2, 3 / 4, 1]);
      assert.deepEqual(result.row.pointsMm, seed.pointsMm);
      assert.equal(result.persistentAnchors.length, anchorIds.filter((id) => id !== null).length);
    }
  });

  test("refuses conflicting marks and a seed without length", (): void => {
    const current = chart([[0, 0, 0], [8, 0, 0], [8, 8, 0], [0, 8, 0]], ["a", "b", "c", "d"]);
    assert.match(
      refusal(transportRecoveryChart(seed, { ...current, anchorIds: ["a", "c", "b", "d"] })),
      /marks in different orders/u,
    );
    assert.match(
      refusal(transportRecoveryChart({ ...seed, pointsMm: [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]] }, current)),
      /no physical length/u,
    );
    assert.throws(() => transportRecoveryChart(seed, { ...current, anchorIds: ["a", "b", "c"] }), /Malformed closed observation chart/u);
    assert.throws(() => transportRecoveryChart(seed, { ...current, corners: [4] }), /name current observations/u);
  });
});
