import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captionLanguageComparisonKey } from "./captionLanguageComparisonKey";

test("folds case only for a valid language tag", () => {
  assert.equal(captionLanguageComparisonKey("en-US"), "en-us");
  assert.equal(captionLanguageComparisonKey("EN-us"), "en-us");
  assert.equal(captionLanguageComparisonKey("not a tag"), null);
});
