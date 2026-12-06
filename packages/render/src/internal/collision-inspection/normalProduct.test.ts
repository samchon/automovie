import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalProduct } from "./normalProduct";

test("admits a product with a zero factor or at least the smallest normal double", () => {
  assert.equal(normalProduct(0, 0, 5), true);
  assert.equal(normalProduct(0, 5, 0), true);
  assert.equal(normalProduct(2 ** -1022, 2 ** -511, 2 ** -511), true);
  assert.equal(normalProduct(-6, 2, -3), true);
});

test("refuses a subnormal product of nonzero factors", () => {
  assert.equal(normalProduct(2 ** -1023, 2 ** -600, 2 ** -423), false);
  assert.equal(normalProduct(0, 2 ** -600, 2 ** -600), false);
});
