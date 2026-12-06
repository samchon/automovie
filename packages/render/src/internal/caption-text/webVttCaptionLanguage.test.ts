import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { webVttCaptionLanguage } from "./webVttCaptionLanguage";

test("keeps the supplied language tag spelling and refuses malformed tags", () => {
  assert.equal(webVttCaptionLanguage("en-US"), "en-US");
  assert.equal(webVttCaptionLanguage("ko"), "ko");
  assert.throws(() => webVttCaptionLanguage("not a tag"), /well-formed RFC 5646 tag/u);
});
