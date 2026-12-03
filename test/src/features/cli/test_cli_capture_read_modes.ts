import { AutoMovieRenderCapture } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieCliCapture } from "automovie";

/**
 * `automovie capture` reads a retained-frame lookup and a native review plan
 * from its own options, without a subject module or video file.
 *
 * Scenarios:
 *
 * 1. `--retained` with its digest, frame range, subject and projection key reads a
 *    drawn lookup with the film view and beauty pass by default.
 * 2. `--video-sha256` with `--stream` reads a decoded lookup on the file view.
 * 3. `--review-rate 30000/1001` with frames and decisive intervals reads the exact
 *    rational plan input.
 * 4. A lookup without its digest, a range written with a fraction, a video digest
 *    without a stream, a module beside a read mode and both read modes together
 *    are refused.
 */
export function test_cli_capture_read_modes(): void {
  function read(
    args: string[],
  ): ReturnType<typeof AutoMovieCliCapture.readHostOptions> {
    return AutoMovieCliCapture.readHostOptions(
      AutoMovieRenderCapture.readArguments(args),
    );
  }
  const digest: string = "a".repeat(64);

  // 1. A drawn lookup.
  TestValidator.equals(
    "drawn lookup",
    read([
      "--retained",
      "media/capture/fixture/record.json",
      "--record-sha256",
      digest,
      "--frames",
      "143:146",
      "--subject",
      "fixture",
      "--projection-key",
      "key",
    ]).retained,
    {
      record: "media/capture/fixture/record.json",
      recordSha256: digest,
      subject: "fixture",
      view: "film",
      pass: "beauty",
      fromFrame: 143,
      endFrame: 146,
      source: { type: "drawn", projectionKey: "key" },
    },
  );

  // 2. A decoded lookup.
  TestValidator.equals(
    "decoded lookup",
    read([
      "--retained",
      "record.json",
      "--record-sha256",
      digest,
      "--frames",
      "0:2",
      "--subject",
      "clip",
      "--video-sha256",
      digest,
      "--stream",
      "1",
      "--limit",
      "2",
    ]).retained,
    {
      record: "record.json",
      recordSha256: digest,
      subject: "clip",
      view: "file",
      pass: "beauty",
      fromFrame: 0,
      endFrame: 2,
      limit: 2,
      source: { type: "video", fileSha256: digest, streamIndex: 1 },
    },
  );

  // 3. A review plan.
  TestValidator.equals(
    "review plan",
    read([
      "--review-rate",
      "30000/1001",
      "--review-frames",
      "0:299",
      "--decisive",
      "143:145,200:201",
    ]).review,
    {
      frameRate: [30000, 1001],
      frames: [0, 299],
      decisive: [
        [143, 145],
        [200, 201],
      ],
    },
  );

  // 4. Refusals.
  for (const args of [
    [
      "--retained",
      "r.json",
      "--frames",
      "0:1",
      "--subject",
      "s",
      "--projection-key",
      "k",
    ],
    [
      "--retained",
      "r.json",
      "--record-sha256",
      digest,
      "--frames",
      "0.5:1",
      "--subject",
      "s",
      "--projection-key",
      "k",
    ],
    [
      "--retained",
      "r.json",
      "--record-sha256",
      digest,
      "--frames",
      "0:1",
      "--subject",
      "s",
      "--video-sha256",
      digest,
    ],
    [
      "--module",
      "src/subjects.ts",
      "--review-rate",
      "24",
      "--review-frames",
      "0:23",
    ],
    [
      "--retained",
      "r.json",
      "--record-sha256",
      digest,
      "--frames",
      "0:1",
      "--subject",
      "s",
      "--projection-key",
      "k",
      "--review-rate",
      "24",
      "--review-frames",
      "0:23",
    ],
  ])
    TestValidator.error(args.join(" "), (): void => {
      read(args);
    });
}
