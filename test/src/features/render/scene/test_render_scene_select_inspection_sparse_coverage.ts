import type { IAutoMovieInspectionDiagnostics as Diagnostics } from "@automovie/interface";
import { AutoMovieRenderInspectionMarks } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

/**
 * A selected checked range reports the findings of every episode that shares
 * one of its samples, also when a sparse capture leaves native gaps inside the
 * episode.
 *
 * Guards the defect where the selection recovered an episode's first frame as
 * its last frame minus its sample count, so a range ending at the episode's
 * first sparse sample read as checked clear.
 *
 * Scenarios:
 *
 * 1. Samples at native frames 6 and 12 of a 24 fps film both check one obligation
 *    and both observe the same finding. The obligation turns from required to
 *    optional between them, which splits its coverage into two one-sample
 *    ranges while the finding stays one two-sample episode.
 * 2. Both ranges select as checked with findings.
 * 3. A third sample at frame 18 checks the obligation clear. Its range starts
 *    after the episode ends and selects as checked clear.
 */
export function test_render_scene_select_inspection_sparse_coverage(): void {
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
  const audit: Diagnostics.IAudit =
    AutoMovieRenderInspectionMarks.reduceEpisodes([
      sample(6, true, [finding]),
      sample(12, false, [finding]),
      sample(18, true, []),
    ]);

  // 1. One sparse episode against three coverage ranges.
  TestValidator.equals(
    "episode frames",
    audit.episodes.map((episode: Diagnostics.IEpisode) => [
      episode.first.time.outputFrame,
      episode.last.outputFrame,
      episode.samples,
    ]),
    [[6, 12, 2]],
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
      [6, 6, "checked-with-findings"],
      [12, 12, "checked-with-findings"],
      [18, 18, "checked-clear"],
    ],
  );
}
