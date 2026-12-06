import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readVideoSceneCuts } from "./readVideoSceneCuts";

describe("readVideoSceneCuts", (): void => {
  test("reads each reported frame's time and score, preferring the filter's time to the header's", (): void => {
    const report: string = [
      "frame:0    pts:12     pts_time:0.5",
      "lavfi.scd.mafd=30.1",
      "lavfi.scd.score=12.25",
      "lavfi.scd.time=0.48",
      "frame:1    pts:60     pts_time:2.5",
      "  lavfi.scd.score=1e1  ",
      "",
    ].join("\r\n");
    assert.deepEqual(readVideoSceneCuts(report), [
      { seconds: 0.48, score: 12.25 },
      { seconds: 2.5, score: 10 },
    ]);
  });

  test("reads an empty report, and lines before the first frame, as no cuts", (): void => {
    assert.deepEqual(readVideoSceneCuts(""), []);
    assert.deepEqual(readVideoSceneCuts("lavfi.scd.score=5\nlavfi.scd.time=1"), []);
  });

  test("refuses a frame without a readable time and score, naming its header", (): void => {
    for (const report of [
      "frame:3 pts:1 pts_time:1\nlavfi.scd.mafd=2",
      "frame:3 pts:1\nlavfi.scd.score=4",
      "frame:3 pts:1 pts_time:N/A\nlavfi.scd.score=4",
      "frame:3 pts:1 pts_time:1\nlavfi.scd.score=nan",
    ])
      assert.throws(
        (): unknown => readVideoSceneCuts(report),
        { message: `The scene-cut report's frame "${report.split("\n", 1).join("")}" has no readable time and score` },
      );
  });
});
