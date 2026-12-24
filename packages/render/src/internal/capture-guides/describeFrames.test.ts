import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import { describeFrames } from "./describeFrames";
import { findFrame } from "./findFrame";
import { framePath } from "./framePath";
import { framePattern } from "./framePattern";
import { passFrames } from "./passFrames";

describe("describeFrames", (): void => {
  it("sorts 120,000 names in the order of the pictures and finds each back", (): void => {
    const frames: IAutoMovieRenderFrameSequence = describeFrames({ folder: "f", count: 120_000 });
    const names: string[] = Array.from({ length: frames.count }, (_: unknown, index: number): string => framePath(frames, index));
    assert.deepEqual([names[0], names[99_999], names[119_999]], ["f/frame_000000.png", "f/frame_099999.png", "f/frame_119999.png"]);
    assert.deepEqual([...names].sort(), names);
    assert.equal(names.every((name: string, index: number): boolean => findFrame(frames, name) === index), true);
    assert.equal(framePattern(frames), "f/frame_%06d.png");
  });

  it("takes the digits of the last number, or more where asked", (): void => {
    assert.deepEqual(
      [[1, 0], [10, 0], [11, 0], [9, 1], [10, 1], [0, 100]].map(([count, first]): number => describeFrames({ count: count!, first }).digits),
      [1, 1, 2, 1, 2, 3],
    );
    assert.equal(describeFrames({ count: 3, digits: 5 }).digits, 5);
    assert.equal(describeFrames({ count: 200, digits: 2 }).digits, 3);
  });

  it("numbers from any first number in any step", (): void => {
    const sheets: IAutoMovieRenderFrameSequence = describeFrames({ prefix: "s-", suffix: ".exr", first: 95, step: 5, count: 3 });
    assert.deepEqual([0, 1, 2].map((index: number): string => framePath(sheets, index)), ["s-095.exr", "s-100.exr", "s-105.exr"]);
    assert.deepEqual(
      ["s-100.exr", "s-101.exr", "s-110.exr", "s-090.exr", "s-95.exr", "t-095.exr", "s-095.png", ""].map((name: string): number | null => findFrame(sheets, name)),
      [1, null, null, null, null, null, null, null],
    );
  });

  it("doubles the per cent signs of a pattern and leaves them in a path", (): void => {
    const frames: IAutoMovieRenderFrameSequence = describeFrames({ folder: "50%", prefix: "a%d", count: 2 });
    assert.equal(framePath(frames, 1), "50%/a%d1.png");
    assert.equal(framePattern(frames), "50%%/a%%d%01d.png");
  });

  it("tags every pass but beauty before the extension", (): void => {
    const frames: IAutoMovieRenderFrameSequence = describeFrames({ count: 2 });
    assert.equal(framePath(passFrames(frames, "depth"), 1), "frame_1.depth.png");
    assert.equal(passFrames(frames, "beauty"), frames);
  });

  it("refuses numbers it cannot write", (): void => {
    assert.throws((): unknown => describeFrames({ count: 1.5 }), /cannot number 1.5 files/);
    assert.throws((): unknown => describeFrames({ count: -1 }), /cannot number -1 files/);
    assert.throws((): unknown => describeFrames({ count: 1, first: -1 }), /starts at a whole number/);
    assert.throws((): unknown => describeFrames({ count: 1, step: 0 }), /counts by whole numbers/);
    assert.throws((): unknown => framePath(describeFrames({ count: 2 }), 2), /2 files has no file 2/);
  });
});
