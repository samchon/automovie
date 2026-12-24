import assert from "node:assert/strict";
import { test } from "vitest";

import { nameCaptureTime } from "./nameCaptureTime";

test("names a frame by its index and any other second by its shortest decimal", (): void => {
  assert.equal(nameCaptureTime({ seconds: (57 * 1001) / 24000, frame: 57 }), "f57");
  assert.deepEqual(
    [0.25, 3, 1.0001, 1.0002, 2.5e-7, 1e-7, 1e21].map((seconds: number): string =>
      nameCaptureTime({ seconds, frame: null }),
    ),
    ["t0_25", "t3", "t1_0001", "t1_0002", "t0_00000025", "t0_0000001", "t1000000000000000000000"],
  );
});
