
import assert from "node:assert/strict";
import { test } from "vitest";
import { planCaptureVideoFrames } from "./planCaptureVideoFrames";

void test("extracts requested frame ranges once and preserves input timestamps", () => {
  const frames = [13, 8, 7, 8, 9];
  const plan = planCaptureVideoFrames({
    file: "input.mp4", directory: "stills", frames, streamIndex: 2, presentation: true,
  });
  assert.deepEqual(plan.arguments, [
    "-hide_banner", "-nostats", "-y", "-copyts", "-i", "input.mp4",
    "-map", "0:2", "-an", "-vf", "select='between(n,7,9)+eq(n,13)',showinfo=checksum=0",
    "-fps_mode", "passthrough", "-pix_fmt", "rgb24", "-start_number", "0", "stills/s%01d.png",
  ]);
  assert.deepEqual([...plan.files], [
    [7, "s0.png"], [8, "s1.png"], [9, "s2.png"], [13, "s3.png"],
  ]);
  assert.deepEqual(frames, [13, 8, 7, 8, 9]);
});

void test("names the stills so that their names sort in frame order", () => {
  for (const count of [10, 11, 100_001]) {
    const plan = planCaptureVideoFrames({
      file: "input.mp4",
      directory: "stills",
      frames: Array.from({ length: count }, (_, index: number): number => index),
    });
    const names = [...plan.files.values()];
    assert.equal(names.length, count);
    assert.ok(names.every((name, index) => index === 0 || names[index - 1]! < name));
  }
});

void test("uses the first video stream and rejects missing or negative frame addresses", () => {
  const props = { file: "input.mp4", directory: "stills", frames: [7] };
  const arguments_ = planCaptureVideoFrames(props).arguments;
  assert.equal(arguments_[arguments_.indexOf("-map") + 1], "0:v:0");
  assert.equal(arguments_[arguments_.indexOf("-vf") + 1], "select='eq(n,7)'");
  assert.equal(arguments_.includes("-copyts"), false);
  assert.throws(() => planCaptureVideoFrames({ ...props, streamIndex: -1 }), /stream index -1 is negative/u);
  assert.throws(() => planCaptureVideoFrames({ ...props, frames: [] }), /at least one frame/u);
  assert.throws(() => planCaptureVideoFrames({ ...props, frames: [0, -1] }), /frame -1/u);
});
