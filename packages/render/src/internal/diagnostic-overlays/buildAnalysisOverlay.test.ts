import type { IAutoMovieAnalysisRun } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import type { IBuildAnalysisOverlayObjectProps } from "./IBuildAnalysisOverlayObjectProps";
import { buildAnalysisOverlay } from "./buildAnalysisOverlay";

/** A run whose metric `heat` has a sample of each value along x. */
function measured(values: readonly number[]): IAutoMovieAnalysisRun {
  return {
    id: "study",
    outcome: {
      success: true,
      metrics: [{ key: "heat", unit: "K", status: "unjudged", value: 1, gap: null }],
      samples: values.map((value, x) => ({ key: "heat", value, position: { x, y: 0, z: 0 } })),
    },
  } as unknown as IAutoMovieAnalysisRun;
}

test("draws the samples of a metric, and tells what it cannot draw as asked", (): void => {
  for (const [title, props, count, range, codes] of [
    ["as asked", { run: measured([1, 3]), metric: "heat", size: 0.1, domain: { min: 0, max: 4 } }, 2, { min: 0, max: 4 }, []],
    ["another metric", { run: measured([1, 3]), metric: "light" }, 0, { min: 0, max: 0 }, ["analysis-without-field"]],
    ["no sample", { run: measured([]), metric: "heat" }, 0, { min: 0, max: 0 }, ["analysis-without-field"]],
    ["no size", { run: measured([1, 3]), metric: "heat", size: 0 }, 2, { min: 1, max: 3 }, ["analysis-point-size"]],
    ["a turned domain", { run: measured([1, 3]), metric: "heat", domain: { min: 4, max: 0 } }, 2, { min: 1, max: 3 }, ["analysis-domain"]],
  ] as const satisfies readonly (readonly [string, IBuildAnalysisOverlayObjectProps, number, object, readonly string[]])[]) {
    const overlay = buildAnalysisOverlay(props);
    assert.equal(overlay.count(), count, title);
    assert.deepEqual(overlay.range(), range, title);
    assert.deepEqual(readDrawFaults(overlay.object).map(({ code }) => code), codes, title);
    overlay.dispose();
  }
});