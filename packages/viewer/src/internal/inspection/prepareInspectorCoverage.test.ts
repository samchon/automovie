import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { AutoMovieRenderInspectionMarks } from "@automovie/render";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { prepareInspectorCoverage } from "./prepareInspectorCoverage";

/** One sample with a finding and a checked row for each of `count` props. */
function packet(count: number, reason: string): IAutoMovieInspectionDiagnostics {
  const names: string[] = Array.from({ length: count }, (_, i) => `prop${i}`);
  return {
    scope: "s",
    time: { filmTime: 1 },
    coverage: [
      ...names.map((name): IAutoMovieInspectionDiagnostics.ICoverage => ({
        check: "contact",
        key: name,
        paths: [name],
        required: true,
        success: true,
      })),
      {
        check: "contact",
        key: "late",
        paths: ["late"],
        required: true,
        success: false,
        type: "deferred",
        code: "time-limit",
        reason,
      },
    ],
    findings: names.map((name): IAutoMovieInspectionDiagnostics.IFinding => ({
      check: "contact",
      key: name,
      code: "penetration",
      paths: [name],
      category: "error",
      confidence: "confirmed",
      message: "Overlap.",
      witness: {},
    })),
  };
}

test.each([8, 16])("reduces one packet of %i rows once across path changes", (count: number): void => {
  const reduced = vi.spyOn(AutoMovieRenderInspectionMarks, "reduceEpisodes");
  try {
    const read = prepareInspectorCoverage();
    const first: IAutoMovieInspectionDiagnostics = packet(count, "No time left.");
    for (const name of ["prop0", "prop1", "prop0"]) {
      const selected = read(first, name);
      assert.deepEqual(selected.coverage.map(({ status }) => status), ["checked-with-findings"]);
      assert.equal(selected.episodes.length, 1);
      assert.equal(selected.totalEpisodes, count);
      assert.equal(selected.totalCoverage, count + 1);
    }
    assert.deepEqual(read(first, "late").coverage.map(({ status }) => status), ["deferred"]);
    assert.equal(reduced.mock.calls.length, 1);
    // A new packet is reduced anew and tells its own reason.
    const [row] = read(packet(count, "Stopped."), "late").coverage;
    assert.ok(row !== undefined && !row.range.coverage.success);
    assert.equal(row.range.coverage.reason, "Stopped.");
    assert.equal(reduced.mock.calls.length, 2);
  } finally {
    reduced.mockRestore();
  }
});
