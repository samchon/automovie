import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { canonicalizeCaptionText } from "./canonicalizeCaptionText";

test("normalizes line endings and control bytes while preserving tabs", () => {
  assert.equal(canonicalizeCaptionText("a\r\nb\rc"), "a\nb\nc");
  assert.equal(canonicalizeCaptionText("a\u0000b\u007fc"), "a b c");
  assert.equal(canonicalizeCaptionText("a\tb"), "a\tb");
});
