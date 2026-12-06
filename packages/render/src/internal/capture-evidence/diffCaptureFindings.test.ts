import type {
  IAutoMovieCaptureFindingDiff,
  IAutoMovieInspectionDiagnostics as Diagnostics,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { diffCaptureFindings } from "./diffCaptureFindings";

describe("diffCaptureFindings", (): void => {
  function finding(
    key: string,
    category: Diagnostics.IFinding["category"] = "error",
    confidence: Diagnostics.IFinding["confidence"] = "confirmed",
  ): Diagnostics.IFinding {
    return {
      check: "contact",
      key,
      code: "contact-gap",
      paths: ["hero/hand"],
      category,
      confidence,
      message: "gap",
      witness: {},
    };
  }

  /** A finding seen on output frames 1 and 2 of a 1 fps shot clock. */
  function episode(observed: Diagnostics.IFinding): Diagnostics.IEpisode {
    const time: Diagnostics.ITime = { filmTime: 1, outputFrame: 1 };
    return {
      scope: "shot",
      first: { time, finding: observed },
      worst: { time, finding: observed },
      last: { filmTime: 2, outputFrame: 2 },
      samples: 2,
      sampledShotClock: true,
    };
  }

  /**
   * A required check of `key` on output frames 0 to 4, or with `stride` 2 on
   * frames 0, 2 and 4, which skips the episode's frame 1.
   */
  function checked(key: string, stride: 1 | 2 = 1): Diagnostics.ICoverageRange {
    return {
      scope: "shot",
      first: { filmTime: 0, outputFrame: 0 },
      last: { filmTime: 4, outputFrame: 4 / stride },
      samples: 4 / stride + 1,
      sampledShotClock: true,
      coverage: { check: "contact", key, required: true, success: true },
    };
  }

  function audit(
    findings: Diagnostics.IFinding[],
    coverage: Diagnostics.ICoverageRange[],
  ): Diagnostics.IAudit {
    return {
      episodes: findings.map(episode),
      coverage,
      observedOutputFrames: 5,
      hasBlockingFinding: false,
      unresolvedRequiredCoverage: false,
    };
  }

  /** The outcome and each entry's state, an unmatched one by its cause. */
  function summary(diff: IAutoMovieCaptureFindingDiff): unknown {
    assert.ok(diff.success);
    return [
      diff.outcome,
      diff.entries.map((entry): string =>
        entry.state === "unmatched"
          ? `unmatched:${entry.cause}`
          : entry.state === "carried"
            ? `carried:${entry.change}`
            : entry.state,
      ),
    ];
  }

  test("names the rounds that have no diagnostics", (): void => {
    const clean: Diagnostics.IAudit = audit([], []);
    assert.deepEqual(diffCaptureFindings({ earlier: undefined, current: clean }), {
      success: false,
      lacking: ["earlier"],
    });
    assert.deepEqual(diffCaptureFindings({ earlier: undefined, current: undefined }), {
      success: false,
      lacking: ["earlier", "current"],
    });
  });

  test("classifies one-round errors against the other round's checked frames", (): void => {
    const cases: readonly (readonly [string, Diagnostics.IAudit, Diagnostics.IAudit, unknown])[] = [
      ["clean", audit([], []), audit([], []), ["same", []]],
      ["new", audit([], [checked("gap")]), audit([finding("gap")], []), ["worse", ["new"]]],
      ["fixed", audit([finding("gap")], []), audit([], [checked("gap")]), ["better", ["fixed"]]],
      ["unchecked", audit([], []), audit([finding("gap")], []), ["same", ["unmatched:not-sampled"]]],
      // Elapsed ranges overlap, but frame 1 was never drawn on the slower grid.
      ["other grid", audit([], [checked("gap", 2)]), audit([finding("gap")], []), ["same", ["unmatched:not-sampled"]]],
    ];
    for (const [name, earlier, current, expected] of cases)
      assert.deepEqual(summary(diffCaptureFindings({ earlier, current })), expected, name);
  });

  test("compares an identity both rounds have by its worst observation", (): void => {
    const coverage: Diagnostics.ICoverageRange[] = [checked("gap")];
    const candidate: Diagnostics.IAudit = audit([finding("gap", "error", "candidate")], coverage);
    const confirmed: Diagnostics.IAudit = audit([finding("gap")], coverage);
    const cases: readonly (readonly [string, Diagnostics.IAudit, Diagnostics.IAudit, unknown])[] = [
      ["worse", candidate, confirmed, ["worse", ["carried:worse"]]],
      ["better", confirmed, candidate, ["better", ["carried:better"]]],
      ["same", confirmed, confirmed, ["same", ["carried:same"]]],
    ];
    for (const [name, earlier, current, expected] of cases)
      assert.deepEqual(summary(diffCaptureFindings({ earlier, current })), expected, name);
  });

  test("decides the outcome by errors alone and withholds better while one is unmatched", (): void => {
    // A new warning changes nothing; a fixed error beside an unchecked one
    // cannot make the round better.
    assert.deepEqual(
      summary(diffCaptureFindings({
        earlier: audit([], [checked("scuff")]),
        current: audit([finding("scuff", "warning")], []),
      })),
      ["same", ["new"]],
    );
    assert.deepEqual(
      summary(diffCaptureFindings({
        earlier: audit([finding("gap")], []),
        current: audit([finding("slip")], [checked("gap")]),
      })),
      ["same", ["unmatched:not-sampled", "fixed"]],
    );
  });
});
