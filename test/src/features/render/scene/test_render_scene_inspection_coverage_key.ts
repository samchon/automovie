import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import {
  AutoMovieRenderDelivery,
  AutoMovieRenderInspectionMarks,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

/**
 * The shared diagnostic identity and delivery gate decide the same obligation
 * and blocking outcome for every reader.
 *
 * Scenarios:
 *
 * 1. A coverage row and a finding with the same check and key share one identity.
 *    Pairs that differ only in where a separator falls, and pairs whose fields
 *    contain JSON or control characters, stay distinct.
 * 2. Only a confirmed error blocks delivery. A candidate error and either warning
 *    do not.
 * 3. Only required deferred or unsupported coverage is unresolved. Checked,
 *    excluded and optional rows are not.
 * 4. The episode reducer reports the same gate the predicates give for one sample
 *    of each finding and coverage row.
 */
export function test_render_scene_inspection_coverage_key(): void {
  // 1. Exact identity.
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage = {
    check: "contact",
    key: "hand/left+cup",
    required: true,
    success: true,
  };
  const finding: IAutoMovieInspectionDiagnostics.IFinding = {
    check: "contact",
    key: "hand/left+cup",
    code: "scene.contact",
    paths: ["hand/left", "cup"],
    category: "error",
    confidence: "confirmed",
    message: "The hand misses the cup.",
    witness: { rank: 1 },
  };
  TestValidator.equals(
    "coverage and finding share one obligation",
    AutoMovieRenderInspectionMarks.coverageKey(coverage),
    AutoMovieRenderInspectionMarks.coverageKey(finding),
  );
  const pairs: readonly (readonly [string, string])[] = [
    ["a,b", "c"],
    ["a", "b,c"],
    ["a:b", "c"],
    ["a", "b:c"],
    ['a"', "b"],
    ["a", '"b'],
    ["a\u0000", "b"],
    ["a", "\u0000b"],
    ["", "ab"],
    ["ab", ""],
  ];
  const keys: Set<string> = new Set(
    pairs.map(([check, key]: readonly [string, string]): string =>
      AutoMovieRenderInspectionMarks.coverageKey({ check, key }),
    ),
  );
  TestValidator.equals("separators never merge pairs", keys.size, pairs.length);

  // 2. Blocking findings.
  const variants: readonly IAutoMovieInspectionDiagnostics.IFinding[] = (
    [
      ["error", "confirmed"],
      ["error", "candidate"],
      ["warning", "confirmed"],
      ["warning", "candidate"],
    ] as const
  ).map(
    ([category, confidence]): IAutoMovieInspectionDiagnostics.IFinding => ({
      ...finding,
      category,
      confidence,
    }),
  );
  TestValidator.equals(
    "only a confirmed error blocks",
    variants.map((row: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
      AutoMovieRenderDelivery.isBlockingInspectionFinding(row),
    ),
    [true, false, false, false],
  );

  // 3. Unresolved coverage.
  const rows: readonly IAutoMovieInspectionDiagnostics.ICoverage[] = [
    coverage,
    { ...coverage, success: false, type: "deferred", reason: "Not run." },
    { ...coverage, success: false, type: "unsupported", reason: "No checker." },
    {
      ...coverage,
      success: false,
      type: "excluded",
      reason: "Authored exclusion.",
    },
    {
      ...coverage,
      required: false,
      success: false,
      type: "deferred",
      reason: "Not run.",
    },
  ];
  TestValidator.equals(
    "only required deferred or unsupported coverage is unresolved",
    rows.map((row: IAutoMovieInspectionDiagnostics.ICoverage): boolean =>
      AutoMovieRenderDelivery.isUnresolvedRequiredCoverage(row),
    ),
    [false, true, true, false, false],
  );

  // 4. The reducer applies the same gate.
  TestValidator.equals(
    "reducer blocking agrees with the finding gate",
    variants.map(
      (row: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
        AutoMovieRenderInspectionMarks.reduceEpisodes([
          {
            scope: "room/shot",
            time: { filmSeconds: 0, outputFrame: 0 },
            findings: [row],
            coverage: [coverage],
          },
        ]).hasBlockingFinding,
    ),
    variants.map((row: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
      AutoMovieRenderDelivery.isBlockingInspectionFinding(row),
    ),
  );
  TestValidator.equals(
    "reducer coverage agrees with the coverage gate",
    rows.map(
      (row: IAutoMovieInspectionDiagnostics.ICoverage): boolean =>
        AutoMovieRenderInspectionMarks.reduceEpisodes([
          {
            scope: "room/shot",
            time: { filmSeconds: 0, outputFrame: 0 },
            findings: [],
            coverage: [row],
          },
        ]).unresolvedRequiredCoverage,
    ),
    rows.map((row: IAutoMovieInspectionDiagnostics.ICoverage): boolean =>
      AutoMovieRenderDelivery.isUnresolvedRequiredCoverage(row),
    ),
  );
}
