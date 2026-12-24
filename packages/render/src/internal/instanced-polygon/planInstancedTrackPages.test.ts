import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IInstancedPolygonTrack } from "./IInstancedPolygonTrack";
import { planInstancedTrackPages } from "./planInstancedTrackPages";

function makeTrack(frames: number, parts: number, rate: number = 24): IInstancedPolygonTrack {
  const order: string[] = Array.from({ length: parts }, (_: unknown, i: number): string => `b${i}`);
  return {
    rate,
    start: 0,
    frames,
    offsets: [0],
    order,
    values: new Float32Array(frames * (parts + 1) * 8),
  };
}

describe("planInstancedTrackPages", (): void => {
  test("fits small cohorts in a single RGBA32F page and computes exact bytes per actor-second", (): void => {
    // 10 actors, 23 parts + 1 root = 24 rows = 48 texels/actor-frame; 25 frames (1 s at 24 Hz).
    const tracks = Array.from({ length: 10 }, (): IInstancedPolygonTrack => makeTrack(25, 23, 24));
    const plan = planInstancedTrackPages(tracks, 4096, 64 * 1024 * 1024);
    assert.equal(plan.pages.length, 1);
    assert.equal(plan.texelsPerFrame, 10 * 24 * 2);
    assert.equal(plan.pages[0]!.startFrame, 0);
    assert.equal(plan.pages[0]!.endFrame, 24);
    assert.equal(plan.pages[0]!.width % 2, 0);
    assert.ok(plan.pages[0]!.width <= 4096);
    assert.ok(plan.pages[0]!.height <= 4096);
    assert.equal(plan.totalBytes, plan.pages[0]!.bytes);
    assert.ok(plan.bytesPerActorSecond > 0);
  });

  test("splits long crowd takes into overlapping-seam pages under maxPageBytes", (): void => {
    // 300 actors x 55 parts (+1 root = 56 rows = 112 texels/actor-frame = 33,600 texels/frame = 537,600 B/frame).
    // 481 frames (20 s at 24 Hz) = ~258.6 MB total -> splits into multiple pages under 64 MiB each.
    const tracks = Array.from({ length: 300 }, (): IInstancedPolygonTrack => ({
      rate: 24,
      start: 0,
      frames: 481,
      offsets: [0],
      order: Array.from({ length: 55 }, (_: unknown, i: number): string => `b${i}`),
      values: new Float32Array(0),
    }));
    const plan = planInstancedTrackPages(tracks, 4096, 64 * 1024 * 1024);
    // 33,600 texels/frame = 537,600 B/frame; 64 MiB holds 124 frames/page -> 4 overlapping pages for 481 frames.
    assert.equal(plan.pages.length, 4);
    for (let i: number = 0; i < plan.pages.length; ++i) {
      const page = plan.pages[i]!;
      assert.ok(page.bytes <= 64 * 1024 * 1024);
      assert.ok(page.width <= 4096 && page.height <= 4096);
      if (i > 0) assert.equal(page.startFrame, plan.pages[i - 1]!.endFrame);
    }
    assert.equal(plan.pages[0]!.startFrame, 0);
    assert.equal(plan.pages[plan.pages.length - 1]!.endFrame, 480);
  });

  test("draws a cohort whose two frames pass the budget, two frames in a page", (): void => {
    // One actor of 3 parts takes 8 texels a frame, 256 bytes for two frames.
    const plan = planInstancedTrackPages([makeTrack(4, 3)], 4096, 16);
    assert.deepEqual(plan.pages.map(({ startFrame, endFrame }) => [startFrame, endFrame]), [[0, 1], [1, 2], [2, 3]]);
  });
});
