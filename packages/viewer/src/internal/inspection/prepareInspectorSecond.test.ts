import assert from "node:assert/strict";
import { test, vi, type MockInstance } from "vitest";

import { formatInspectorSecond } from "./formatInspectorSecond";
import { prepareInspectorSecond } from "./prepareInspectorSecond";

test("a running clock opens one number format and prints as a single second does", (): void => {
  const expected: readonly string[] = [0, 1 / 24, 2, 61.5].map(
    (second: number): string => formatInspectorSecond(second, 24, true),
  );
  const opened: MockInstance = vi.spyOn(Intl, "NumberFormat");
  try {
    const show: (seconds: number) => string = prepareInspectorSecond(24, true);
    assert.deepEqual([0, 1 / 24, 2, 61.5].map(show), expected);
    assert.equal(opened.mock.calls.length, 1);
  } finally {
    opened.mockRestore();
  }
});
