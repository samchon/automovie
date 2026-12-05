import { assert, test } from "../../../../../test/src/support/unit";

import { prepareViaPoints } from "./prepareViaPoints";

test("keeps each coordinate between its stops and passes both keys exactly", () => {
  const { at } = prepareViaPoints([2, 6], [[0, 12], [8, -4]], ["stop", "stop"]);
  assert.deepEqual(at(1), [0, 12]);
  assert.deepEqual(at(2), [0, 12]);
  assert.deepEqual(at(4), [4, 4]);
  assert.deepEqual(at(6), [8, -4]);
  assert.deepEqual(at(7), [8, -4]);
  // Between two rests, 10u³ − 15u⁴ + 6u⁵ advances 53/512 at quarter time.
  assert.deepEqual(at(3), [0.828125, 10.34375]);
  assert.deepEqual(at(5), [7.171875, -2.34375]);
  assert.deepEqual(at(3), [0.828125, 10.34375]);
});
