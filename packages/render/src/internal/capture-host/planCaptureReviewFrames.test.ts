import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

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
