import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import {
  AutoMovieRenderDelivery,
  AutoMovieRenderInspectionMarks,
} from "../../index";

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

describe("inspection obligations", (): void => {
  test(
    "uses one identity for the same checked obligation and its finding",
    (): void => {
      assert.equal(
        AutoMovieRenderInspectionMarks.coverageKey(coverage),
        AutoMovieRenderInspectionMarks.coverageKey(finding),
      );
    },
  );
  test(
    "keeps separators, quotes and control characters within their own identity fields",
    (): void => {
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
        pairs.map(([check, key]): string =>
          AutoMovieRenderInspectionMarks.coverageKey({ check, key }),
        ),
      );
      assert.equal(keys.size, pairs.length);
    },
  );
  test(
    "blocks delivery only for a confirmed error",
    (): void => {
      const cases: readonly (readonly [
        IAutoMovieInspectionDiagnostics.IFinding["category"],
        IAutoMovieInspectionDiagnostics.IFinding["confidence"],
        boolean,
      ])[] = [
        ["error", "confirmed", true],
        ["error", "candidate", false],
        ["warning", "confirmed", false],
        ["warning", "candidate", false],
      ];
      for (const [category, confidence, blocks] of cases) {
        const observed: IAutoMovieInspectionDiagnostics.IFinding = { ...finding, category, confidence };
        assert.equal(
          AutoMovieRenderDelivery.isBlockingInspectionFinding(observed),
          blocks,
        );
        const audit: IAutoMovieInspectionDiagnostics.IAudit =
          AutoMovieRenderInspectionMarks.reduceEpisodes([
            {
              scope: "room/shot",
              time: { filmTime: 0, outputFrame: 0 },
              findings: [observed],
              coverage: [coverage],
            },
          ]);
        assert.equal(audit.hasBlockingFinding, blocks);
      }
    },
  );
  test(
    "leaves only required deferred or unsupported obligations unresolved",
    (): void => {
      const cases: readonly (readonly [IAutoMovieInspectionDiagnostics.ICoverage, boolean])[] = [
        [coverage, false],
        [{ ...coverage, success: false, type: "deferred", reason: "Not run." }, true],
        [
          { ...coverage, success: false, type: "unsupported", reason: "No checker." },
          true,
        ],
        [
          { ...coverage, success: false, type: "excluded", reason: "Authored exclusion." },
          false,
        ],
        [
          {
            ...coverage,
            required: false,
            success: false,
            type: "deferred",
            reason: "Not run.",
          },
          false,
        ],
      ];
      for (const [obligation, unresolved] of cases) {
        assert.equal(
          AutoMovieRenderDelivery.isUnresolvedRequiredCoverage(obligation),
          unresolved,
        );
        const audit: IAutoMovieInspectionDiagnostics.IAudit =
          AutoMovieRenderInspectionMarks.reduceEpisodes([
            {
              scope: "room/shot",
              time: { filmTime: 0, outputFrame: 0 },
              findings: [],
              coverage: [obligation],
            },
          ]);
        assert.equal(audit.unresolvedRequiredCoverage, unresolved);
      }
    },
  );
});
