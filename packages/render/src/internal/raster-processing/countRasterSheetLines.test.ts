import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { countRasterSheetLines } from "./countRasterSheetLines";

describe("countRasterSheetLines", (): void => {
  test("takes the most lines any caption wraps to, at least one", (): void => {
    // A 32-pixel cell at scale 1 holds 7 characters a line.
    assert.equal(countRasterSheetLines([], 32, 12), 1);
    assert.equal(countRasterSheetLines(["a"], 32, 12), 1);
    assert.equal(countRasterSheetLines(["a", "f30 1.000s beauty", "ab cd ef"], 32, 12), 3);
  });
});
