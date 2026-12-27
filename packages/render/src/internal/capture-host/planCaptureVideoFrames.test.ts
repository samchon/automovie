
import assert from "node:assert/strict";
import { test } from "vitest";
import { planCaptureVideoFrames } from "./planCaptureVideoFrames";

void test("extracts requested frame ranges once and preserves input timestamps", () => {
  const frames = [13, 8, 7, 8, 9];
  const plan = planCaptureVideoFrames({
    file: "input.mp4", directory: "stills", frames, streamIndex: 2, clock: { path: "stills/clock.txt" },
  });
  assert.deepEqual(plan.arguments, [
    "-hide_banner", "-nostats", "-y", "-copyts", "-i", "input.mp4",
    "-map", "0:2", "-an", "-vf", "select='between(n,7,9)+eq(n,13)'",
    "-fps_mode", "passthrough", "-start_number", "0", "stills/s%01d.png",
    // The same frames again, each with its ticks on the stream's own time base.
    "-map", "0:2", "-an", "-vf", "select='between(n,7,9)+eq(n,13)'",
    "-fps_mode", "passthrough", "-enc_time_base", "-1", "-f", "framecrc", "stills/clock.txt",
  ]);
  const later = planCaptureVideoFrames({
    file: "input.mp4", directory: "stills", frames, clock: { path: "stills/clock.txt", major: 7 },
  }).arguments;
  assert.equal(later[later.indexOf("-enc_time_base") + 1], "demux");
  assert.deepEqual([...plan.files], [
    [7, "s0.png"], [8, "s1.png"], [9, "s2.png"], [13, "s3.png"],
  ]);
  assert.deepEqual(frames, [13, 8, 7, 8, 9]);
});

void test("names the stills so that their names sort in frame order", () => {
  // On both sides of a change of digits.
  for (const count of [10, 11]) {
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

void test("gives a filter longer than a command line takes as a file, by the option of the version", () => {
  const props = { file: "input.mp4", directory: "stills" };
  const lone = Array.from({ length: 5_000 }, (_, index: number): number => index * 2);
  for (const [major, option] of [[undefined, "-filter_script:v"], [6, "-filter_script:v"], [7, "-/filter:v"], [8, "-/filter:v"]] as const) {
    const plan = planCaptureVideoFrames({ ...props, frames: lone, filterFile: { path: "out/f.txt", ...(major === undefined ? {} : { major }) } });
    assert.equal(plan.arguments[plan.arguments.indexOf(option) + 1], "out/f.txt");
    assert.equal(plan.arguments.includes("-vf"), false);
    assert.deepEqual(plan.script, { path: "out/f.txt", text: `select='${lone.map((n: number): string => `eq(n,${n})`).join("+")}'` });
    assert.ok(plan.arguments.join(" ").length < 1_000);
  }
  assert.equal(planCaptureVideoFrames({ ...props, frames: [7], filterFile: { path: "out/f.txt" } }).script, undefined);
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
