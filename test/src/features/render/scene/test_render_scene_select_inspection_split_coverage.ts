import type { IAutoMovieInspectionDiagnostics as Diagnostics } from "@automovie/interface";
import { AutoMovieRenderInspectionMarks } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

/**
 * A selected checked range reports the findings of every episode that shares
 * one of its samples, also when the episode's coverage splits into several
 * ranges.
 *
 * Guards a selection that dates an episode by its last sample alone, which
 * reads the range ending at the episode's first sample as checked clear, and
 * one that rounds a first witness drawn between frames down to the native frame
 * before it, which reads that clear sample as having findings.
 *
 * Scenarios:
 *
 * 1. Native frames 5 to 8 of a 24 fps film check one obligation. Frames 6 and 7
 *    observe the same finding, first witnessed half a frame before frame 6. The
 *    obligation is optional at frames 5 and 7 and required at 6 and 8, so its
 *    coverage splits into four one-sample ranges while the finding stays one
 *    two-sample episode.
 * 2. The ranges at frames 6 and 7 select as checked with findings.
 * 3. The ranges at frames 5 and 8 lie outside the episode's samples and select as
 *    checked clear, although the first witness falls after frame 5.
 */
export function test_render_scene_select_inspection_split_coverage(): void {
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
      time: { filmSeconds: frame / 24, outputFrame: frame },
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
    witness: { time: { filmSeconds: 5.5 / 24 } },
  };
  const audit: Diagnostics.IAudit =
    AutoMovieRenderInspectionMarks.reduceEpisodes([
      sample(5, false, []),
      sample(6, true, [swept]),
      sample(7, false, [finding]),
      sample(8, true, []),
    ]);

  // 1. One episode over consecutive frames against four coverage ranges.
  TestValidator.equals(
    "episode frames",
    audit.episodes.map((episode: Diagnostics.IEpisode) => [
      episode.first.time.filmSeconds * 24,
      episode.last.outputFrame,
      episode.samples,
    ]),
    [[5.5, 7, 2]],
  );

  // 2 and 3. Each range keeps the outcome of its own samples.
  const selected: AutoMovieRenderInspectionMarks.ISelectedDiagnostics =
    AutoMovieRenderInspectionMarks.selectDiagnostics({
      observations: audit,
      paths: ["actor"],
    });
  TestValidator.equals(
    "range outcomes",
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
  );
}
