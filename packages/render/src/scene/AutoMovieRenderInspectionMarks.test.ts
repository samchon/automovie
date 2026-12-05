import { AutoMovieRenderInspectionMarks } from "@automovie/render";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { createInspectionMarkCoverageKey } from "../internal/diagnostic-overlays/createInspectionMarkCoverageKey";
import { selectInspectionDiagnostics } from "../internal/diagnostic-overlays/selectInspectionDiagnostics";

describe("AutoMovieRenderInspectionMarks", (): void => {
  test("merges legends, keys coverage and reduces and selects diagnostics through the package entry", (): void => {
    assert.deepEqual(
      AutoMovieRenderInspectionMarks.mergeLegends([
        [{ label: "edge", color: 1, count: 1 }],
        [{ label: "edge", color: 1, count: 2 }],
      ]),
      [{ label: "edge", color: 1, count: 3 }],
    );
    const row = { check: "contact", key: "gap", required: true, success: true } as const;
    assert.equal(AutoMovieRenderInspectionMarks.coverageKey(row), createInspectionMarkCoverageKey(row));
    const observations = AutoMovieRenderInspectionMarks.reduceEpisodes([
      { scope: "shot", time: { filmTime: 0, outputFrame: 0 }, coverage: [row], findings: [] },
    ]);
    assert.equal(observations.observedOutputFrames, 1);
    const selected = AutoMovieRenderInspectionMarks.selectDiagnostics({ observations, paths: [] });
    assert.deepEqual(selected, selectInspectionDiagnostics({ observations, paths: [] }));
  });
});
