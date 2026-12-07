import assert from "node:assert/strict";
import { test } from "vitest";
import { assertSingleGuidePass } from "./assertSingleGuidePass";

test("requires exactly one distinct guide pass", () => {
  assert.equal(assertSingleGuidePass(["depth", "depth"]), "depth");
  assert.throws(() => assertSingleGuidePass([]), /received 0/u);
  assert.throws(() => assertSingleGuidePass(["depth", "mask"]), /received 2/u);
});
