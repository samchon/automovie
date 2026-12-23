import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { escapeInspectionText } from "./escapeInspectionText";
import { unescapeInspectionText } from "./unescapeInspectionText";

describe("unescapeInspectionText", (): void => {
  test("reads back what the escape wrote, once", (): void => {
    for (const text of ["plain", "50%", "a,b", "%2C", "　wide"])
      assert.equal(unescapeInspectionText(escapeInspectionText(text, "%,　")), text);
    assert.equal(unescapeInspectionText("%252C"), "%2C");
  });

  test("refuses a % without two digits at its position, and codes that are no text", (): void => {
    assert.throws(() => unescapeInspectionText("%2"), /at position 0 /u);
    assert.throws(() => unescapeInspectionText("ab%zz"), /at position 2 /u);
    assert.throws(() => unescapeInspectionText("%FF"), /no UTF-8/u);
  });
});
