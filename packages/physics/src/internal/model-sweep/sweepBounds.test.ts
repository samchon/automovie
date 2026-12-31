import assert from "node:assert/strict";
import { test } from "vitest";

import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { difference } from "./difference";
import { rate } from "./rate";
import { stepTo } from "./stepTo";

test("directed travel and phase retain exact ties and enclose the lost low bit", () => {
  // Above 2^54 the grid spacing is four and the exact displacement is W+1.
  const world = 2 ** 54;
  assert.equal(difference(world, -1), world + 4);
  assert.equal(-upperSum(-world, -1), world);
  assert.equal(upperProduct(Number.MIN_VALUE, 0.5), Number.MIN_VALUE);
  assert.equal(rate(0, 1, 0, Number.MIN_VALUE), Infinity);
  // The nearest 8/3 rounds down. The nearest 1/10 rounds up.
  assert.equal(rate(0, 2, 0, 0.75), 8 / 3 + 2 ** -51);
  assert.equal(stepTo(0, 1, 10, true), 0.1 - 2 ** -56);
  assert.equal(stepTo(0, 1, 8, true), 0.125);
  // A three-quarter ulp step would round up past the licensed phase.
  assert.equal(stepTo(0.5, 3 * 2 ** -55, 1, true), 0.5);
});
