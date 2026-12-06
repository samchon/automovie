import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { webVttLineSetting } from "./webVttLineSetting";

describe("webVttLineSetting", (): void => {
  test("spells the WebVTT line setting of each placement", (): void => {
    assert.equal(webVttLineSetting({ id: "c1" }), "");
    assert.equal(webVttLineSetting({ id: "c1", placement: "top" }), " line:0");
    assert.equal(webVttLineSetting({ id: "c1", placement: "bottom" }), " line:-1");
  });
});
