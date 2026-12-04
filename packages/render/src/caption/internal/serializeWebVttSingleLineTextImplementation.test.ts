import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { serializeWebVttSingleLineTextImplementation } from "./serializeWebVttSingleLineTextImplementation";

test("flattens control whitespace and escapes markup for single-line text", () => {
  assert.equal(serializeWebVttSingleLineTextImplementation("a\nb\tc"), "a b c");
  assert.equal(serializeWebVttSingleLineTextImplementation("<b>&</b>"), "&lt;b&gt;&amp;&lt;/b&gt;");
});
