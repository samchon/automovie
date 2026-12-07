import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { parseCapturePlanRequestSubject } from "./parseCapturePlanRequestSubject";

describe("parseCapturePlanRequestSubject", (): void => {
  test("returns null for an absent key and keeps a name as given", (): void => {
    assert.equal(parseCapturePlanRequestSubject(null), null);
    assert.equal(parseCapturePlanRequestSubject(" starter "), " starter ");
  });

  test("refuses a blank name", (): void => {
    assert.throws(
      (): string | null => parseCapturePlanRequestSubject("  "),
      { message: 'Capture subject "  " is not a subject name' },
    );
  });
});
