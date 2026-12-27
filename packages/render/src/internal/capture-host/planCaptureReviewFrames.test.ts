
import assert from "node:assert/strict";
import { test } from "vitest";
import { planCaptureReviewFrames } from "./planCaptureReviewFrames";

void test("selects the longest allowed native stride from exact review clocks", () => {
  assert.deepEqual(planCaptureReviewFrames({ frameRate: [24, 1], frames: [10, 18], decisive: [[11, 12]] }), {
    type: "planned", frames: [10, 11, 12, 14, 16, 18], largestGap: [2, 24],
  });
  assert.deepEqual(planCaptureReviewFrames({ frameRate: [30, 1], frames: [10, 18], decisive: [[12, 13], [11, 12]] }), {
    type: "planned", frames: [10, 11, 12, 13, 16, 18], largestGap: [3, 30],
  });
  assert.deepEqual(planCaptureReviewFrames({ frameRate: [30_000, 1001], frames: [10, 15] }), {
    type: "planned", frames: [10, 12, 14, 15], largestGap: [2002, 30_000],
  });
  assert.deepEqual(planCaptureReviewFrames({ frameRate: [10, 1], frames: [2, 4] }), {
    type: "planned", frames: [2, 3, 4], largestGap: [1, 10],
  });
});

void test("keeps all slower frames and distinguishes one frame from a gap", () => {
  assert.deepEqual(planCaptureReviewFrames({ frameRate: [8, 1], frames: [9, 11] }), {
    type: "planned", frames: [9, 10, 11], largestGap: [1, 8],
  });
  assert.deepEqual(planCaptureReviewFrames({ frameRate: [8, 1], frames: [9, 11], largestGap: [1, 10] }), {
    type: "source-rate-below-review", frames: [9, 10, 11], largestGap: [1, 8],
  });
  assert.deepEqual(planCaptureReviewFrames({ frameRate: [30, 1], frames: [7, 7] }), {
    type: "planned", frames: [7], largestGap: null,
  });
});

void test("refuses ranges and decisive windows outside the authored native interval", () => {
  assert.throws(() => planCaptureReviewFrames({ frameRate: [0, 1], frames: [1, 3] }), /positive rational rate/u);
  assert.throws(() => planCaptureReviewFrames({ frameRate: [30, 1], frames: [3, 1] }), /consecutive native frame addresses/u);
  assert.throws(() => planCaptureReviewFrames({
    frameRate: [30, 1], frames: [1, 3], decisive: [[2, 4]],
  }), /decisive interval/u);
});

void test("chooses the frames of a movement and leaves a still shot at the largest gap", () => {
  // Still for a minute at 60 frames a second, but for 80 ms from frame 1,800 on
  // in which a fist goes 0.3 of the picture's height.
  const picture = (frame: number): ReadonlyMap<string, [number, number][]> =>
    new Map([["fist", [[(0.3 * Math.min(5, Math.max(0, frame - 1800))) / 5, 0]]]]);
  const plan = planCaptureReviewFrames({ frameRate: [60, 1], frames: [0, 3600], movement: { picture } });
  assert.deepEqual(
    plan.frames.filter((frame: number): boolean => frame > 1780 && frame < 1820),
    [1800, 1801, 1802, 1803, 1804, 1805],
  );
  assert.ok(Math.abs(plan.movement!.largestStep - 0.06) < 1e-9);
  const still = planCaptureReviewFrames({
    frameRate: [60, 1], frames: [0, 3600], movement: { picture: () => new Map([["wall", [[0, 0]]]]) },
  });
  assert.equal(still.frames.length, 31);
  assert.deepEqual(still.largestGap, [120, 60]);
});

void test("raises the share until a budget holds and states it", () => {
  let reads: number = 0;
  const picture = (frame: number): ReadonlyMap<string, [number, number][]> => {
    ++reads;
    return new Map([["cart", [[frame / 100, 0]]]]);
  };
  const props = { frameRate: [24, 1], frames: [0, 100] } as const;
  assert.equal(planCaptureReviewFrames({ ...props, movement: { picture, share: 0.021 } }).frames.length, 51);
  reads = 0;
  const fewer = planCaptureReviewFrames({ ...props, movement: { picture, share: 0.021, most: 11 } });
  // However often the share is raised, each picture is placed once.
  assert.equal(reads, 101);
  assert.ok(fewer.frames.length <= 11);
  assert.ok(fewer.movement!.share >= 0.1);
});
