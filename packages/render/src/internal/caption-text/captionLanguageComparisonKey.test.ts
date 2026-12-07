import assert from "node:assert/strict";
import { test } from "vitest";
import { captionLanguageComparisonKey } from "./captionLanguageComparisonKey";

test("folds case only for a valid language tag", () => {
  assert.equal(captionLanguageComparisonKey("en-US"), "en-us");
  assert.equal(captionLanguageComparisonKey("EN-us"), "en-us");
  assert.equal(captionLanguageComparisonKey("not a tag"), null);
});
