import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { firstCaptionSpanEndingAfter } from "./firstCaptionSpanEndingAfter";

describe("firstCaptionSpanEndingAfter", (): void => {
  const ENTRIES: { frameEnd: number }[] = [
    { frameEnd: 10 },
    { frameEnd: 20 },
    { frameEnd: 20 },
    { frameEnd: 35 },
  ];

  test("finds the first span whose end lies after the frame", (): void => {
    assert.equal(firstCaptionSpanEndingAfter(ENTRIES, 0), 0);
    assert.equal(firstCaptionSpanEndingAfter(ENTRIES, 9), 0);
    assert.equal(firstCaptionSpanEndingAfter(ENTRIES, 10), 1);
    assert.equal(firstCaptionSpanEndingAfter(ENTRIES, 19), 1);
    assert.equal(firstCaptionSpanEndingAfter(ENTRIES, 20), 3);
  });

  test("returns the length when every span ends by the frame", (): void => {
    assert.equal(firstCaptionSpanEndingAfter(ENTRIES, 35), 4);
    assert.equal(firstCaptionSpanEndingAfter([], 0), 0);
  });
});
