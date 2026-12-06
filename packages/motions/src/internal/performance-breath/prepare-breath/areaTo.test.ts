import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { areaTo } from "./areaTo";

test("integrates the cube of a linear envelope in closed form from a cut's area", () => {
  // From 0 to 2 the envelope runs 0 -> 1, so its cube integrates to 2/4.
  assert.equal(areaTo({ time: 0, value: 0, area: 0 }, 2, 1), 0.5);
  // A constant envelope of 1 integrates to its span, added to the cut's area.
  assert.equal(areaTo({ time: 1, value: 1, area: 3 }, 4, 1), 6);
  // Backwards from a cut the area is signed.
  assert.equal(areaTo({ time: 4, value: 1, area: 0 }, 1, 1), -3);
});
