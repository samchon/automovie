import { TestValidator } from "@nestia/e2e";

import { planVideoSceneCuts } from "../../../../../packages/render/src/internal/encoded-media/planVideoSceneCuts";

/**
 * `planVideoSceneCuts` writes the ffmpeg arguments that print each scene cut's
 * time to a report file, escaping the file once as a filter option and again
 * inside the filter graph.
 *
 * Scenarios:
 *
 * 1. Report "a:b,c.txt" at threshold 10 escapes the colon at both levels
 *    and the comma at the graph level.
 * 2. Threshold -1 is refused, and thresholds 0 and 100 are accepted.
 * 3. An explicit stream index maps to the chosen input stream.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names filter-path escaping, threshold limits and selected stream mapping.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the scene-cut planner and compares its ordered FFmpeg arguments, threshold handling and explicit stream mapping.
 * @evidence contracts/development/testing.md#independent-expectations FFmpeg filter options require escaping the colon and filter graphs also require escaping a comma. Stream mapping addresses the explicit input index when present.
 */
export function test_render_capture_plan_video_scene_cuts(): void {
  TestValidator.equals(
    "arguments",
    planVideoSceneCuts({
      file: "film.mp4",
      report: "a:b,c.txt",
      threshold: 10,
    }),
    [
      "-hide_banner",
      "-nostats",
      "-i",
      "film.mp4",
      "-map",
      "0:v:0",
      "-an",
      "-vf",
      "scdet=threshold=10,metadata=mode=select:key=lavfi.scd.time,metadata=mode=print:file=a\\\\:b\\,c.txt",
      "-f",
      "null",
      "-",
    ],
  );
  TestValidator.error("threshold -1", (): unknown =>
    planVideoSceneCuts({ file: "f", report: "r", threshold: -1 }),
  );
  TestValidator.equals(
    "the bounds",
    [0, 100].map(
      (threshold: number): number =>
        planVideoSceneCuts({ file: "f", report: "r", threshold }).length,
    ),
    [12, 12],
  );
  const selected = planVideoSceneCuts({
    file: "f",
    report: "r",
    threshold: 10,
    streamIndex: 3,
  });
  TestValidator.equals(
    "explicit stream",
    selected[selected.indexOf("-map") + 1],
    "0:3",
  );
}
