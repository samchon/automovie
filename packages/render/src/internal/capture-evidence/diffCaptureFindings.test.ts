import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { diffCaptureFindings } from "./diffCaptureFindings";

test("diffCaptureFindings compares the findings of two rounds", (): void => {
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
                time: { filmTime: 1, outputFrame: 1 },
                finding: finding(),
              },
              worst: {
                time: { filmTime: 1, outputFrame: 1 },
                finding: finding(),
              },
              last: { filmTime: 2, outputFrame: 2 },
              samples: 2,
              sampledShotClock: true,
            },
          ]
        : [],
      coverage: props.checked
        ? [
            {
              scope: "s",
              first: { filmTime: 0, outputFrame: 0 },
              last: { filmTime: 4, outputFrame: props.slow === true ? 2 : 4 },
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

  assert.deepEqual(
    diffCaptureFindings({
      earlier: undefined,
      current: audit({ episode: false, checked: false }),
    }),
    { success: false, lacking: ["earlier"] },
    "omitted",
  );
  assert.deepEqual(
    diffCaptureFindings({
      earlier: audit({ episode: false, checked: false }),
      current: audit({ episode: false, checked: false }),
    }),
    { success: true, outcome: "same", entries: [] },
    "clean",
  );

  const added = diffCaptureFindings({
    earlier: audit({ episode: false, checked: true }),
    current: audit({ episode: true, checked: false }),
  });
  assert.deepEqual(
    added.success
      ? [added.outcome, added.entries.map((entry): string => entry.state)]
      : null,
    ["worse", ["new"]],
    "new",
  );
  const removed = diffCaptureFindings({
    earlier: audit({ episode: true, checked: false }),
    current: audit({ episode: false, checked: true }),
  });
  assert.deepEqual(
    removed.success
      ? [removed.outcome, removed.entries.map((entry): string => entry.state)]
      : null,
    ["better", ["fixed"]],
    "fixed",
  );
  const unsampled = diffCaptureFindings({
    earlier: audit({ episode: false, checked: false }),
    current: audit({ episode: true, checked: false }),
  });
  assert.deepEqual(
    unsampled.success
      ? [
          unsampled.outcome,
          unsampled.entries.map((entry): string =>
            entry.state === "unmatched" ? entry.cause : entry.state,
          ),
        ]
      : null,
    ["same", ["not-sampled"]],
    "unmatched",
  );

  const slower = diffCaptureFindings({
    earlier: audit({ episode: false, checked: true, slow: true }),
    current: audit({ episode: true, checked: false }),
  });
  assert.deepEqual(
    slower.success
      ? [
          slower.outcome,
          slower.entries.map((entry): string =>
            entry.state === "unmatched" ? entry.cause : entry.state,
          ),
        ]
      : null,
    ["same", ["not-sampled"]],
    "overlapping elapsed times without common frame coverage",
  );
});
