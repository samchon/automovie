import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";
import { lastPresentationFrame } from "./lastPresentationFrame";
import { readPresentationFrameTime } from "./readPresentationFrameTime";

const FPS: number = 24_000 / 1001;

/** Whether a second is after (1), on (0) or before (-1) the exact boundary `frame · 1001 / 24000`. */
function side(seconds: number, frame: number): number {
  // A binary64 second below 2^7 is a whole number of 2^-60 s once it is 2^-7 s or later.
  const difference: bigint = BigInt(seconds * AutoMovieGeometryMath.pow(2, 60)) * 24_000n - BigInt(frame * 1001) * (1n << 60n);
  return difference > 0n ? 1 : difference < 0n ? -1 : 0;
}

test("includes the endpoint of both whole and partial frames", () => {
  assert.equal(lastPresentationFrame(2, 24), 48);
  assert.equal(lastPresentationFrame(0.1, 24), 3);
  assert.equal(lastPresentationFrame(0, 24), 0);
  // 24 frames of 1001/24000 s are 1.001 s, so one second is 23.976 of them and 10 s are 239.76.
  assert.equal(lastPresentationFrame(1.001, FPS), 24);
  assert.equal(lastPresentationFrame(1, FPS), 24);
  assert.equal(lastPresentationFrame(10, FPS), 240);
  // Half a frame later the film has one more.
  assert.equal(lastPresentationFrame(1.001 + 1001 / 48_000, FPS), 25);
});

test("asks for the film's own second of every frame at a rational rate, on whichever side it was rounded", () => {
  const sides: Set<number> = new Set();
  for (let frame: number = 1; frame <= 2_000; ++frame) {
    // The one division rounds the exact boundary to the nearest binary64 second.
    const boundary: number = (frame * 1001) / 24_000;
    sides.add(side(boundary, frame));
    assert.equal(readPresentationFrameTime(frame, 1_000, FPS), boundary);
    assert.equal(lastPresentationFrame(boundary, FPS), frame);
  }
  assert.deepEqual([...sides].sort(), [-1, 0, 1]);
  assert.equal(readPresentationFrameTime(0, 1_000, FPS), 0);
  assert.equal(readPresentationFrameTime(3, 0.1, 24), 0.1);
});
