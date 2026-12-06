import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertSingleGuidePass } from "./assertSingleGuidePass";

test("requires exactly one distinct guide pass", () => {
  assert.equal(assertSingleGuidePass(["depth", "depth"]), "depth");
  assert.throws(() => assertSingleGuidePass([]), /received 0/u);
  assert.throws(() => assertSingleGuidePass(["depth", "mask"]), /received 2/u);
});
