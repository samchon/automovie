import { AutoMovieRenderCapture } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

/**
 * `planVideoFrames` plans the FFmpeg extraction of chosen frames.
 *
 * Scenarios:
 *
 * 1. An explicit stream and source PTS tracking apply to the selected frame.
 * 2. A negative stream index is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names explicit stream selection, timestamp evidence and negative stream refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Examines native arguments produced for a selected stream and submits a negative stream index.
 * @evidence contracts/development/testing.md#independent-expectations Showinfo after select reports only frame seven's presentation timestamp, and copyts precedes the input. Stream 2 is an absolute input address.
 */
export function test_render_capture_plan_video_frames(): void {
  const exact: string[] = AutoMovieRenderCapture.planVideoFrames({
    file: "in.mp4",
    frames: [7],
    directory: "out",
    streamIndex: 2,
    presentation: true,
  });
  TestValidator.equals("exact stream", exact[exact.indexOf("-map") + 1], "0:2");
  TestValidator.equals(
    "exact selected clock",
    exact[exact.indexOf("-vf") + 1],
    "select='eq(n,7)',showinfo=checksum=0",
  );
  TestValidator.predicate(
    "input PTS before decoding",
    exact.includes("-copyts") && exact.indexOf("-copyts") < exact.indexOf("-i"),
  );
  TestValidator.error("invalid stream", () =>
    AutoMovieRenderCapture.planVideoFrames({
      file: "in.mp4",
      frames: [7],
      directory: "out",
      streamIndex: -1,
    }),
  );
}
