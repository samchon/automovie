import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { diffCaptureFindings } from "../../../../../packages/render/src/capture/internal/diffCaptureFindings";

type Audit = IAutoMovieInspectionDiagnostics.IAudit;

function finding(): IAutoMovieInspectionDiagnostics.IFinding {
  return {
    check: "contact",
    key: "hand-prop",
    code: "contact-gap",
    paths: ["hero/hand"],
    category: "error",
    confidence: "confirmed",
    message: "gap",
    witness: {},
  };
}

/** A finding sampled at 1 fps and coverage on the same or a slower grid. */
function audit(props: {
  episode: boolean;
  checked: boolean;
  slow?: boolean;
}): Audit {
  return {
    episodes: props.episode
      ? [
          {
            scope: "s",
            first: {
              time: { filmSeconds: 1, outputFrame: 1 },
              finding: finding(),
            },
            worst: {
              time: { filmSeconds: 1, outputFrame: 1 },
              finding: finding(),
            },
            last: { filmSeconds: 2, outputFrame: 2 },
            samples: 2,
            sampledShotClock: true,
          },
        ]
      : [],
    coverage: props.checked
      ? [
          {
            scope: "s",
            first: { filmSeconds: 0, outputFrame: 0 },
            last: { filmSeconds: 4, outputFrame: props.slow === true ? 2 : 4 },
            samples: props.slow === true ? 3 : 5,
            sampledShotClock: true,
            coverage: {
              check: "contact",
              key: "hand-prop",
              required: true,
              success: true,
            },
          },
        ]
      : [],
    observedOutputFrames: props.checked
      ? props.slow === true
        ? 3
        : 5
      : props.episode
        ? 2
        : 0,
    hasBlockingFinding: false,
    unresolvedRequiredCoverage: false,
  };
}

/**
 * `diffCaptureFindings` compares the findings of two rounds.
 *
 * Scenarios:
 *
 * 1. A missing round is omitted, naming which one is lacking.
 * 2. Two clean rounds are the same with no entries.
 * 3. An error only the current round has, where the earlier round checked that
 *    span, is `new` and the outcome is worse.
 * 4. The same error only the earlier round has, where the current round checked
 *    the span, is `fixed` and the outcome is better.
 * 5. An error whose span the other round never sampled is `unmatched` with the
 *    cause `not-sampled`, and the outcome stays the same.
 * 6. Coverage at 0.5 fps observes only seconds 0, 2 and 4. It cannot classify a
 *    finding from frames 1 and 2 at 1 fps because second 1 was not checked.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines finding changes only across sampled coverage and omission of missing comparison rounds.
 * @evidence contracts/development/testing.md#behavioral-verification Compares prepared absent, clean, altered and unmatched rounds, including different frame-rate grids over the same elapsed time.
 * @evidence contracts/development/testing.md#independent-expectations A difference counts as new or fixed only where the other scan observed its span. A 0.5 fps grid omits second 1 despite overlapping elapsed time.
 */
export function test_render_capture_diff_capture_findings(): void {
  TestValidator.equals(
    "omitted",
    diffCaptureFindings({
      earlier: undefined,
      current: audit({ episode: false, checked: false }),
    }),
    { success: false, lacking: ["earlier"] },
  );
  TestValidator.equals(
    "clean",
    diffCaptureFindings({
      earlier: audit({ episode: false, checked: false }),
      current: audit({ episode: false, checked: false }),
    }),
    { success: true, outcome: "same", entries: [] },
  );

  const added = diffCaptureFindings({
    earlier: audit({ episode: false, checked: true }),
    current: audit({ episode: true, checked: false }),
  });
  TestValidator.equals(
    "new",
    added.success
      ? [added.outcome, added.entries.map((entry): string => entry.state)]
      : null,
    ["worse", ["new"]],
  );
  const removed = diffCaptureFindings({
    earlier: audit({ episode: true, checked: false }),
    current: audit({ episode: false, checked: true }),
  });
  TestValidator.equals(
    "fixed",
    removed.success
      ? [removed.outcome, removed.entries.map((entry): string => entry.state)]
      : null,
    ["better", ["fixed"]],
  );
  const unsampled = diffCaptureFindings({
    earlier: audit({ episode: false, checked: false }),
    current: audit({ episode: true, checked: false }),
  });
  TestValidator.equals(
    "unmatched",
    unsampled.success
      ? [
          unsampled.outcome,
          unsampled.entries.map((entry): string =>
            entry.state === "unmatched" ? entry.cause : entry.state,
          ),
        ]
      : null,
    ["same", ["not-sampled"]],
  );

  const slower = diffCaptureFindings({
    earlier: audit({ episode: false, checked: true, slow: true }),
    current: audit({ episode: true, checked: false }),
  });
  TestValidator.equals(
    "overlapping elapsed times without common frame coverage",
    slower.success
      ? [
          slower.outcome,
          slower.entries.map((entry): string =>
            entry.state === "unmatched" ? entry.cause : entry.state,
          ),
        ]
      : null,
    ["same", ["not-sampled"]],
  );
}
