import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isViewName } from "./isViewName";

test("knows a bare name as a view name", () => {
  assert.equal(isViewName("front"), true);
  assert.equal(isViewName("hero_close"), true);
});

test("refuses the film camera, switched views, fixed views and malformed text", () => {
  assert.equal(isViewName("film"), false);
  assert.equal(isViewName("front@ortho"), false);
  assert.equal(isViewName("0,1,2:0,0,0"), false);
  assert.equal(isViewName(""), false);
  assert.equal(isViewName("a b"), false);
});
