import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readInspectorEventTime } from "./readInspectorEventTime";

describe("readInspectorEventTime", (): void => {
  test("shows an event at its nearest frame, from the first to the exact end", (): void => {
    // 5.6 s at 12 fps ends between two regular frames.
    assert.equal(readInspectorEventTime(0.03, 5.6, 12), 0);
    assert.equal(readInspectorEventTime(0.05, 5.6, 12), 1 / 12);
    assert.equal(readInspectorEventTime(1.06, 5.6, 12), 13 / 12);
    assert.equal(readInspectorEventTime(5.6, 5.6, 12), 5.6);
  });

  test("shows an event at its own second without a frame rate", (): void => {
    assert.equal(readInspectorEventTime(1.06, 5.6, null), 1.06);
  });
});
