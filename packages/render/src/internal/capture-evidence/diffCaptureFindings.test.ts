import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCaptureFindingDiff,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import { reduceInspectionEpisodes } from "../diagnostic-overlays/reduceInspectionEpisodes";
import { diffCaptureFindings } from "./diffCaptureFindings";

describe("diffCaptureFindings", (): void => {
  function finding(
    key: string,
    category: IAutoMovieInspectionDiagnostics.IFinding["category"] = "error",
    confidence: IAutoMovieInspectionDiagnostics.IFinding["confidence"] = "confirmed",
  ): IAutoMovieInspectionDiagnostics.IFinding {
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
  function episode(observed: IAutoMovieInspectionDiagnostics.IFinding): IAutoMovieInspectionDiagnostics.IEpisode {
    const time: IAutoMovieInspectionDiagnostics.ITime = { filmTime: 1, outputFrame: 1 };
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
  function checked(key: string, stride: 1 | 2 = 1): IAutoMovieInspectionDiagnostics.ICoverageRange {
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
    findings: IAutoMovieInspectionDiagnostics.IFinding[],
    coverage: IAutoMovieInspectionDiagnostics.ICoverageRange[],
  ): IAutoMovieInspectionDiagnostics.IAudit {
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
    const clean: IAutoMovieInspectionDiagnostics.IAudit = audit([], []);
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
    const cases: readonly (readonly [string, IAutoMovieInspectionDiagnostics.IAudit, IAutoMovieInspectionDiagnostics.IAudit, unknown])[] = [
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
    const coverage: IAutoMovieInspectionDiagnostics.ICoverageRange[] = [checked("gap")];
    const candidate: IAutoMovieInspectionDiagnostics.IAudit = audit([finding("gap", "error", "candidate")], coverage);
    const confirmed: IAutoMovieInspectionDiagnostics.IAudit = audit([finding("gap")], coverage);
    const cases: readonly (readonly [string, IAutoMovieInspectionDiagnostics.IAudit, IAutoMovieInspectionDiagnostics.IAudit, unknown])[] = [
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

describe("finding comparisons on reduced inspection samples", (): void => {
  type ISample = Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;

  /** Supply the exact checked samples without rendering or encoding pictures. */
  function rounds() {
    const audits = new Map<string, IAutoMovieInspectionDiagnostics.IAudit | undefined>();
    return (
      text: string,
      sample: ((seconds: number) => ISample) | null,
      scope: string = "shot",
      fps: number = 10,
    ): IAutoMovieCaptureFindingDiff | undefined => {
      const fields = new URLSearchParams(text);
      const current = sample === null ? undefined : reduceInspectionEpisodes(
        fields.get("at")!.split(",").map((at): IAutoMovieInspectionDiagnostics => {
          const filmTime: number = Number(at);
          return { scope, time: { filmTime, outputFrame: filmTime * fps }, ...sample(filmTime) };
        }),
      );
      audits.set(fields.get("round")!, current);
      const id = fields.get("compare");
      if (!id) return undefined;
      assert.ok(audits.has(id));
      return diffCaptureFindings({ earlier: audits.get(id), current });
    };
  }

  function finding(
    key: string,
    rank?: number,
    confidence: "candidate" | "confirmed" = "confirmed",
    category: "error" | "warning" = "error",
  ): IAutoMovieInspectionDiagnostics.IFinding {
    return {
      check: "probe",
      key,
      code: `probe-${key}`,
      paths: [key],
      category,
      confidence,
      message: `probe ${key}`,
      witness: rank === undefined ? {} : { rank },
    };
  }
  function row(
    key: string,
    status: "checked" | "deferred" = "checked",
  ): IAutoMovieInspectionDiagnostics.ICoverage {
    return status === "checked"
      ? { check: "probe", key, required: true, success: true }
      : {
          check: "probe",
          key,
          required: true,
          success: false,
          type: status,
          reason: "budget",
        };
  }
  const fixed: (
    findings: IAutoMovieInspectionDiagnostics.IFinding[],
    coverage: IAutoMovieInspectionDiagnostics.ICoverage[],
  ) => (seconds: number) => ISample =
    (
      findings: IAutoMovieInspectionDiagnostics.IFinding[],
      coverage: IAutoMovieInspectionDiagnostics.ICoverage[],
    ): ((seconds: number) => ISample) =>
    (): ISample => ({ findings, coverage });
  function states(
    diff: IAutoMovieCaptureFindingDiff | undefined,
  ): [string, string[]] | null {
    return diff?.success === true
      ? [
          diff.outcome,
          diff.entries.map(
            (entry: IAutoMovieCaptureFindingDiff.IEntry): string =>
              `${entry.key}:${entry.state}${
                entry.state === "carried"
                  ? `:${entry.change}`
                  : entry.state === "unmatched"
                    ? `:${entry.cause}`
                    : ""
              }`,
          ),
        ]
      : null;
  }

  test("compares severity, confidence and missing ranks", (): void => {
    const compare = rounds();
    // 2. A deeper rank.
    compare("at=1&round=w1", fixed([finding("a", 0.02)], [row("a")]));
    assert.deepEqual(states(
        compare(
          "at=1&round=w2&compare=w1",
          fixed([finding("a", 0.05)], [row("a")]),
        ),
      ),
      ["worse", ["a:carried:worse"]],
    );

    // 3. Confidence before rank.
    compare(
      "at=1&round=c1",
      fixed([finding("a", 0.5, "candidate")], [row("a")]),
    );
    assert.deepEqual(states(
        compare(
          "at=1&round=c2&compare=c1",
          fixed([finding("a", 0.1)], [row("a")]),
        ),
      ),
      ["worse", ["a:carried:worse"]],
    );

    // 4. An absent rank.
    compare("at=1&round=n1", fixed([finding("a")], [row("a")]));
    assert.deepEqual(states(
        compare(
          "at=1&round=n2&compare=n1",
          fixed([finding("a", 0.01)], [row("a")]),
        ),
      ),
      ["worse", ["a:carried:worse"]],
    );
  });

  test("separates deferred, unsampled, new and fixed findings", (): void => {
    const compare = rounds();
    // 5. A deferred obligation.
    compare("at=1&round=d1", fixed([finding("a")], [row("a")]));
    assert.deepEqual(states(
        compare(
          "at=1&round=d2&compare=d1",
          fixed([], [row("a", "deferred")]),
        ),
      ),
      ["same", ["a:unmatched:deferred"]],
    );

    // 6. An unsampled second.
    compare("at=1&round=s1", fixed([finding("a")], [row("a")]));
    assert.deepEqual(states(compare("at=2&round=s2&compare=s1", fixed([], [row("a")]))),
      ["same", ["a:unmatched:not-sampled"]],
    );

    // 7. One fixed and one unmatched error.
    compare(
      "at=1&round=m1",
      fixed([finding("a"), finding("b")], [row("a"), row("b")]),
    );
    assert.deepEqual(states(
        compare(
          "at=1&round=m2&compare=m1",
          fixed([], [row("a"), row("b", "deferred")]),
        ),
      ),
      ["same", ["a:fixed", "b:unmatched:deferred"]],
    );

    // 8. A new error.
    compare("at=1&round=e1", fixed([], [row("a")]));
    assert.deepEqual(states(
        compare(
          "at=1&round=e2&compare=e1",
          fixed([finding("a")], [row("a")]),
        ),
      ),
      ["worse", ["a:new"]],
    );

    // 9. A new warning.
    compare("at=1&round=v1", fixed([], [row("v")]));
    assert.deepEqual(states(
        compare(
          "at=1&round=v2&compare=v1",
          fixed([finding("v", 0.1, "confirmed", "warning")], [row("v")]),
        ),
      ),
      ["same", ["v:new"]],
    );
  });

  test("keeps each episode witness and requires coverage in both directions", (): void => {
    const compare = rounds();
    // 10. Two episodes of one identity.
    compare(
      "at=1,2&round=p1",
      (seconds: number): ISample => ({
        findings: [finding("a", seconds === 1 ? 0.1 : 0.3)],
        coverage: [row("a")],
      }),
    );
    const split: IAutoMovieCaptureFindingDiff | undefined = compare(
      "at=1,2&round=p2&compare=p1",
      fixed([finding("a", 0.2)], [row("a")]),
    );
    assert.deepEqual(split?.success === true
        ? split.entries.map(
            (entry: IAutoMovieCaptureFindingDiff.IEntry): unknown[] => [
              entry.state,
              entry.state === "carried" ? entry.change : null,
              entry.earlier?.finding.witness.rank,
              entry.earlier?.time.filmTime,
            ],
          )
        : null,
      [["carried", "better", 0.3, 2]],
    );

    // 11. An earlier record without diagnostics.
    compare("at=1&round=o1", null);
    assert.deepEqual(compare("at=1&round=o2&compare=o1", fixed([], [row("a")])),
      { success: false, lacking: ["earlier"] },
    );

    // 12. A lower rank at a different time is not a measured improvement.
    compare("at=1&round=t1", fixed([finding("a", 0.3)], [row("a")]));
    const disjoint: IAutoMovieCaptureFindingDiff | undefined = compare(
      "at=2&round=t2&compare=t1",
      fixed([finding("a", 0.1)], [row("a")]),
    );
    assert.deepEqual(states(disjoint),
      ["same", ["a:unmatched:not-sampled"]],
    );
    const unmatched: IAutoMovieCaptureFindingDiff.IEntry | undefined =
      disjoint?.success === true ? disjoint.entries[0] : undefined;
    assert.deepEqual([unmatched?.earlier?.time.filmTime, unmatched?.current?.time.filmTime],
      [1, 2],
    );

    // 13. A common sample cannot establish what happened at an omitted episode.
    const partial: IAutoMovieCaptureFindingDiff | undefined = compare(
      "at=1&round=p3&compare=p1",
      fixed([finding("a", 0.05)], [row("a")]),
    );
    assert.deepEqual(states(partial),
      ["same", ["a:unmatched:not-sampled"]],
    );
    const omittedWorst: IAutoMovieCaptureFindingDiff.IEntry | undefined =
      partial?.success === true ? partial.entries[0] : undefined;
    assert.deepEqual(omittedWorst?.earlier?.time.filmTime,
      2,
    );

    // 14. Returning a finding in a deferred sample does not check its obligation.
    compare(
      "at=1&round=q1",
      fixed([finding("a", 0.3), finding("b", 0.3)], [row("a"), row("b")]),
    );
    assert.deepEqual(states(
        compare(
          "at=1&round=q2&compare=q1",
          fixed(
            [finding("a", 0.1), finding("b", 0.1)],
            [row("a"), row("b", "deferred")],
          ),
        ),
      ),
      ["same", ["a:carried:better", "b:unmatched:deferred"]],
    );

    // 15. Equal film seconds in different occurrences cannot establish coverage.
    assert.deepEqual(states(
        compare(
          "at=1&round=t3&compare=t1",
          fixed([finding("a", 0.1)], [row("a")]),
          "another-shot",
        ),
      ),
      ["same", ["a:unmatched:not-sampled", "a:unmatched:not-sampled"]],
    );

    // 16. The old round must also cover the moments this round observed.
    assert.deepEqual(states(
        compare(
          "at=1,2&round=t4&compare=t1",
          (seconds: number): ISample => ({
            findings: seconds === 2 ? [finding("a", 0.1)] : [],
            coverage: [row("a")],
          }),
        ),
      ),
      ["same", ["a:unmatched:not-sampled"]],
    );

    // 17. The same checked rank does not change the round.
    assert.deepEqual(states(
        compare(
          "at=1&round=t5&compare=t1",
          fixed([finding("a", 0.3)], [row("a")]),
        ),
      ),
      ["same", ["a:carried:same"]],
    );
  });

  test("distinguishes sparse and dense clock coverage with the same endpoints", (): void => {
    const compare = rounds();
    // 18. Equal elapsed bounds can enclose different sampled frames.
    const dense: string = "at=0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1";
    const sparse: string = "at=0,0.5,1";
    function atTenth(seconds: number): ISample {
      return {
        findings: seconds === 0.1 ? [finding("a", 9)] : [],
        coverage: [row("a")],
      };
    }
    compare(`${dense}&round=g1`, atTenth);
    const carriedAcrossGrids: IAutoMovieCaptureFindingDiff | undefined =
      compare(
        `${sparse}&round=g2&compare=g1`,
        (seconds: number): ISample => ({
          findings: seconds === 0.5 ? [finding("a", 1)] : [],
          coverage: [row("a")],
        }),
        "shot",
        2,
      );
    const fixedAcrossGrids: IAutoMovieCaptureFindingDiff | undefined =
      compare(
        `${sparse}&round=g3&compare=g1`,
        fixed([], [row("a")]),
        "shot",
        2,
      );
    const newAcrossGrids: IAutoMovieCaptureFindingDiff | undefined =
      compare(`${dense}&round=g4&compare=g3`, atTenth);
    assert.deepEqual([carriedAcrossGrids, fixedAcrossGrids, newAcrossGrids].map(states),
      Array.from({ length: 3 }, (): [string, string[]] => [
        "same",
        ["a:unmatched:not-sampled"],
      ]),
    );
    assert.deepEqual(states(
        compare(`${dense}&round=g5&compare=g1`, fixed([], [row("a")])),
      ),
      ["better", ["a:fixed"]],
    );
    compare("at=0.5&round=g6", fixed([finding("a", 2)], [row("a")]));
    assert.deepEqual(states(
        compare(
          "at=0.5&round=g7&compare=g6",
          fixed([], [row("a")]),
          "shot",
          2,
        ),
      ),
      ["better", ["a:fixed"]],
    );
  });
});
