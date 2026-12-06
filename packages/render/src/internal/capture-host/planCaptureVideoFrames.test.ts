import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { planCaptureVideoFrames } from "./planCaptureVideoFrames";

void test("extracts requested frame ranges once and preserves input timestamps", () => {
  const frames = [13, 8, 7, 8, 9];
  const arguments_ = planCaptureVideoFrames({
    file: "input.mp4", directory: "stills", frames, streamIndex: 2, presentation: true,
  });
  assert.deepEqual(arguments_, [
    "-hide_banner", "-nostats", "-y", "-copyts", "-i", "input.mp4",
    "-map", "0:2", "-an", "-vf", "select='between(n,7,9)+eq(n,13)',showinfo=checksum=0",
    "-fps_mode", "passthrough", "-pix_fmt", "rgb24", "-start_number", "0", "stills/s%05d.png",
  ]);
  assert.deepEqual(frames, [13, 8, 7, 8, 9]);
});

void test("uses the first video stream and rejects missing or negative frame addresses", () => {
  const props = { file: "input.mp4", directory: "stills", frames: [7] };
  const arguments_ = planCaptureVideoFrames(props);
  assert.equal(arguments_[arguments_.indexOf("-map") + 1], "0:v:0");
  assert.equal(arguments_[arguments_.indexOf("-vf") + 1], "select='eq(n,7)'");
  assert.equal(arguments_.includes("-copyts"), false);
  assert.throws(() => planCaptureVideoFrames({ ...props, streamIndex: -1 }), /stream index -1 is negative/u);
  assert.throws(() => planCaptureVideoFrames({ ...props, frames: [] }), /at least one frame/u);
  assert.throws(() => planCaptureVideoFrames({ ...props, frames: [0, -1] }), /frame -1/u);
});
