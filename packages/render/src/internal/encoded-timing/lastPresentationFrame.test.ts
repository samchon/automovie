import assert from "node:assert/strict";
import { test } from "vitest";
import { lastPresentationFrame } from "./lastPresentationFrame";
import { readPresentationFrameTime } from "./readPresentationFrameTime";
import { withFrameGrid } from "./withFrameGrid";

test("includes the endpoint of both whole and partial frames", () => {
  assert.equal(lastPresentationFrame(2, 24), 48);
  assert.equal(lastPresentationFrame(0.1, 24), 3);
  assert.equal(lastPresentationFrame(0, 24), 0);
});

test("asks for the film's own second of every frame at a rational rate", () => {
  const fps: number = 24_000 / 1001;
  for (let frame: number = 0; frame <= 2000; ++frame)
    assert.equal(
      readPresentationFrameTime(frame, 1000, fps),
      withFrameGrid(fps, (grid) => grid.seconds(frame)),
    );
  assert.equal(readPresentationFrameTime(3, 0.1, 24), 0.1);
});
