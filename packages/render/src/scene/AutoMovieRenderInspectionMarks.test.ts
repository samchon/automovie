import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionDiagnostics as Diagnostics,
  IAutoMovieInspectionLegendEntry,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderInspectionMarks } from "../index";

describe("AutoMovieRenderInspectionMarks", (): void => {
  test("mergeInspectionLegends adds the counts of entries that share a label", (): void => {
    const first: IAutoMovieInspectionLegendEntry[] = [
      { label: "edge", color: 0xff0000, count: 2 },
      { label: "defect", color: 0x00ff00, count: 1 },
    ];
    assert.deepEqual(
      [
        AutoMovieRenderInspectionMarks.mergeLegends([
          first,
          [{ label: "edge", color: 0xff0000, count: 3 }],
        ]),
        first[0]!.count,
      ],
      [
        [
          { label: "edge", color: 0xff0000, count: 5 },
          { label: "defect", color: 0x00ff00, count: 1 },
        ],
        2,
      ],
      "merged",
    );
    assert.throws(
      (): unknown =>
      AutoMovieRenderInspectionMarks.mergeLegends([
        [{ label: "edge", color: 0xff0000, count: 1 }],
        [{ label: "edge", color: 0x0000ff, count: 1 }],
      ]),
      (): boolean => true,
      "two colours",
    );
  });

  test("reduces findings into ordered coverage and episodes", (): void => {
    /** An obligation that was fully checked for one sample. */
    const CHECKED: IAutoMovieInspectionDiagnostics.ICoverage = {
      check: "penetration",
      key: "actor/arm+bed/frame",
      required: true,
      success: true,
    };

    /** Supply one simple output-clock sample and its penetration obligation. */
    function frame(
      outputFrame: number,
      finding?: IAutoMovieInspectionDiagnostics.IFinding,
      scope: string = "room/shot",
      coverage: readonly IAutoMovieInspectionDiagnostics.ICoverage[] = [CHECKED],
    ): IAutoMovieInspectionDiagnostics {
      return {
        scope,
        time: { filmTime: outputFrame / 4, outputFrame },
        findings: finding === undefined ? [] : [finding],
        coverage,
      };
    }

    /** Supply one observation of the same canonical part pair. */
    function observation(
      rank: number,
      confidence: IAutoMovieInspectionDiagnostics.IFinding["confidence"] = "confirmed",
    ): IAutoMovieInspectionDiagnostics.IFinding {
      return {
        check: CHECKED.check,
        key: CHECKED.key,
        code: "scene.penetration",
        paths: ["actor/arm", "bed/frame"],
        category: "error",
        confidence,
        message: "The arm passes into the bed frame.",
        witness: { rank },
      };
    }

    /** Read the coverage interval's identity and observed frame count. */
    function coverageInterval(
      range: IAutoMovieInspectionDiagnostics.ICoverageRange,
    ): readonly [string, string, number | undefined, number | undefined, number] {
      return [
        range.scope,
        range.coverage.success ? "checked" : range.coverage.type,
        range.first.outputFrame,
        range.last.outputFrame,
        range.samples,
      ];
    }

    const repeated: IAutoMovieInspectionDiagnostics = frame(
      1,
      observation(99, "candidate"),
    );
    const impact: IAutoMovieInspectionDiagnostics.IAudit =
      AutoMovieRenderInspectionMarks.reduceEpisodes(
        [
          frame(0),
          repeated,
          structuredClone(repeated),
          frame(2, observation(2)),
          frame(3, observation(2)),
          frame(4),
          frame(5, observation(4)),
        ],
        6,
      );
    assert.deepEqual(
      impact.observedOutputFrames,
      6,
      "one output count per repeated cell",
    );
    assert.deepEqual(
      impact.episodes.length,
      2,
      "clear sample starts a separate episode",
    );
    assert.deepEqual(
      impact.episodes.map((episode: IAutoMovieInspectionDiagnostics.IEpisode) => [
        episode.first.time.outputFrame,
        episode.first.finding.confidence,
        episode.worst.time.outputFrame,
        episode.last.outputFrame,
        episode.samples,
      ]),
      [
        [1, "candidate", 2, 3, 3],
        [5, "confirmed", 5, 5, 1],
      ],
      "source order, evidence precedence and earlier winning tie",
    );
    assert.deepEqual(
      impact.coverage.map(coverageInterval),
      [["room/shot", "checked", 0, 5, 6]],
      "one checked range spans the known six frames",
    );
    assert.deepEqual(
      impact.coverage[0]?.sampledShotClock,
      true,
      "unaddressed film samples keep clock provenance too",
    );
    assert.deepEqual(
      impact.hasBlockingFinding,
      true,
      "confirmed error blocks known coverage",
    );
    assert.deepEqual(
      impact.unresolvedRequiredCoverage,
      false,
      "all declared output frames were inspected",
    );

    const deferred: IAutoMovieInspectionDiagnostics.ICoverage = {
      ...CHECKED,
      success: false,
      type: "deferred",
      reason: "Required narrow-phase check did not run.",
    };
    const interrupted: IAutoMovieInspectionDiagnostics.IAudit =
      AutoMovieRenderInspectionMarks.reduceEpisodes([
        frame(0, observation(1)),
        frame(0, observation(1), "other/shot"),
        frame(1, observation(2)),
        frame(1, undefined, "other/shot", [deferred]),
        frame(2, observation(3), "room/shot", []),
        frame(2, observation(4), "other/shot"),
        frame(4, observation(5)),
        frame(5, observation(6), "next/shot"),
      ]);
    assert.deepEqual(
      interrupted.episodes.map(
        (episode: IAutoMovieInspectionDiagnostics.IEpisode) => [
          episode.scope,
          episode.first.time.outputFrame,
          episode.last.outputFrame,
          episode.samples,
        ],
      ),
      [
        ["room/shot", 0, 1, 2],
        ["other/shot", 0, 0, 1],
        ["room/shot", 2, 2, 1],
        ["other/shot", 2, 2, 1],
        ["room/shot", 4, 4, 1],
        ["next/shot", 5, 5, 1],
      ],
      "overlapping shots, unchecked observations, gaps and cuts split correctly",
    );
    assert.deepEqual(
      interrupted.coverage.map(coverageInterval),
      [
        ["room/shot", "checked", 0, 1, 2],
        ["other/shot", "checked", 0, 0, 1],
        ["other/shot", "deferred", 1, 1, 1],
        ["other/shot", "checked", 2, 2, 1],
        ["room/shot", "checked", 4, 4, 1],
        ["next/shot", "checked", 5, 5, 1],
      ],
      "coverage loss and output gaps do not become checked ranges",
    );
    assert.deepEqual(
      interrupted.unresolvedRequiredCoverage,
      true,
      "required deferral is visible",
    );

    const swept: IAutoMovieInspectionDiagnostics.IFinding = {
      ...observation(2),
      witness: {
        rank: 2,
        time: { filmTime: 0.875, shot: { path: "room/shot", time: 0.375 } },
        interval: { start: 0.75, end: 0.9375 },
        point: { x: 1, y: 2, z: 3 },
        measurements: [
          { name: "pts", value: "9007199254740993", unit: "1/48000 s" },
        ],
      },
    };
    const sparse: IAutoMovieInspectionDiagnostics.IAudit =
      AutoMovieRenderInspectionMarks.reduceEpisodes([
        { ...frame(1, swept), time: { filmTime: 1 } },
        { ...frame(2, observation(3)), time: { filmTime: 1.125 } },
      ]);
    const witness: IAutoMovieInspectionDiagnostics.IObservation =
      sparse.episodes[0]!.first;
    assert.deepEqual(
      [
        sparse.episodes.length,
        sparse.observedOutputFrames,
        witness.time.outputFrame,
      ],
      [2, 0, undefined],
      "off-grid samples never invent adjacency or frames",
    );
    assert.equal(
      ((): boolean =>
        nclose(witness.time.filmTime, 0.875) &&
        nclose(witness.time.shot?.time ?? -1, 0.375))(),
      true,
      "actual witness keeps film and shot clocks",
    );
    assert.deepEqual(
      witness.finding.witness.measurements?.[0]?.value,
      "9007199254740993",
      "native decimal value survives",
    );

    const complete: IAutoMovieInspectionDiagnostics.IAudit =
      AutoMovieRenderInspectionMarks.reduceEpisodes(
        [
          frame(0, observation(1, "candidate"), "room/shot", [
            CHECKED,
            {
              ...deferred,
              key: "optional corner",
              success: false,
              type: "unsupported",
              required: false,
            },
          ]),
          frame(1, { ...observation(2), category: "warning" }, "room/shot", [
            CHECKED,
            {
              ...deferred,
              key: "managed interior",
              success: false,
              type: "excluded",
              reason: "Formation owner excludes internal pairs.",
            },
          ]),
        ],
        2,
      );
    assert.deepEqual(
      [complete.hasBlockingFinding, complete.unresolvedRequiredCoverage],
      [false, false],
      "candidate, warning and explicit exclusion leave the gate clear",
    );
    const incomplete: IAutoMovieInspectionDiagnostics.IAudit =
      AutoMovieRenderInspectionMarks.reduceEpisodes([frame(0), frame(2)], 3);
    assert.deepEqual(
      [incomplete.observedOutputFrames, incomplete.unresolvedRequiredCoverage],
      [2, true],
      "a missing output index is unresolved even with checked samples",
    );

    assert.throws(
      (): void => {
      AutoMovieRenderInspectionMarks.reduceEpisodes([frame(1), frame(0)]);
    },
      (): boolean => true,
      "decreasing film seconds are refused",
    );
    assert.throws(
      () =>
      AutoMovieRenderInspectionMarks.reduceEpisodes(
        [{ ...frame(0), time: { filmTime: 0, outputFrame: -1 } }],
        1,
      ),
      (): boolean => true,
      "a negative output index is refused",
    );
    assert.throws(
      (): void => {
        AutoMovieRenderInspectionMarks.reduceEpisodes([
          frame(1, observation(1)),
          frame(1, observation(2)),
        ]);
      },
      (): boolean => true,
      "changed evidence at the same scoped sample is refused",
    );
    assert.throws(
      (): void => {
        AutoMovieRenderInspectionMarks.reduceEpisodes([
          frame(1),
          {
            ...frame(1, undefined, "other/shot"),
            time: { filmTime: 0.5, outputFrame: 1 },
          },
        ]);
      },
      (): boolean => true,
      "one output index cannot name two film times",
    );

    const addressed: IAutoMovieInspectionDiagnostics.IAudit =
      AutoMovieRenderInspectionMarks.reduceEpisodes([
        frame(0, undefined, "room/shot", [
          { ...CHECKED, check: "contact:part", key: "edge" },
          { ...CHECKED, check: "contact", key: "part:edge" },
        ]),
      ]);
    assert.deepEqual(
      addressed.coverage.map(({ coverage }) => [coverage.check, coverage.key]),
      [
        ["contact:part", "edge"],
        ["contact", "part:edge"],
      ],
      "separator characters cannot merge distinct coverage obligations",
    );

    const placed: IAutoMovieInspectionDiagnostics.IAudit =
      AutoMovieRenderInspectionMarks.reduceEpisodes(
        [28, 29, 30].map(
          (outputFrame: number): IAutoMovieInspectionDiagnostics => {
            const filmTime: number = outputFrame / 24;
            return {
              ...frame(outputFrame, observation(1)),
              time: {
                filmTime,
                outputFrame,
                shot: { path: "room/shot", time: filmTime - 0.17 },
              },
            };
          },
        ),
      );
    assert.deepEqual(
      [
        placed.coverage.map((range) => [range.samples, range.sampledShotClock]),
        placed.episodes.map((episode) => [
          episode.samples,
          episode.sampledShotClock,
        ]),
      ],
      [[[3, true]], [[3, true]]],
      "one 24 fps shot stays compact when subtracting from its nonzero origin",
    );
  });

  test("selects findings across split observation ranges", (): void => {
    const finding: Diagnostics.IFinding = {
      check: "collision",
      key: "hand|prop",
      code: "penetration",
      paths: ["actor/hand", "prop"],
      category: "error",
      confidence: "confirmed",
      message: "The hand enters the prop.",
      witness: {},
    };
    function sample(
      frame: number,
      required: boolean,
      findings: readonly Diagnostics.IFinding[],
    ): Diagnostics {
      return {
        scope: "shot",
        time: { filmTime: frame / 24, outputFrame: frame },
        findings,
        coverage: [
          {
            check: finding.check,
            key: finding.key,
            paths: finding.paths,
            required,
            success: true,
          },
        ],
      };
    }
    const swept: Diagnostics.IFinding = {
      ...finding,
      witness: { time: { filmTime: 5.5 / 24 } },
    };
    const audit: Diagnostics.IAudit =
      AutoMovieRenderInspectionMarks.reduceEpisodes([
        sample(5, false, []),
        sample(6, true, [swept]),
        sample(7, false, [finding]),
        sample(8, true, []),
      ]);

    // One episode over consecutive frames against four coverage ranges.
    assert.deepEqual(
      audit.episodes.map((episode: Diagnostics.IEpisode) => [
        episode.first.time.filmTime * 24,
        episode.last.outputFrame,
        episode.samples,
      ]),
      [[5.5, 7, 2]],
      "episode frames",
    );

    // 2 and 3. Each range keeps the outcome of its own samples.
    const selected: AutoMovieRenderInspectionMarks.ISelectedDiagnostics =
      AutoMovieRenderInspectionMarks.selectDiagnostics({
        observations: audit,
        paths: ["actor"],
      });
    assert.deepEqual(
      selected.coverage.map(
        ({ range, status }: AutoMovieRenderInspectionMarks.ISelectedCoverage) => [
          range.first.outputFrame,
          range.last.outputFrame,
          status,
        ],
      ),
      [
        [5, 5, "checked-clear"],
        [6, 6, "checked-with-findings"],
        [7, 7, "checked-with-findings"],
        [8, 8, "checked-clear"],
      ],
      "range outcomes",
    );
  });
});
