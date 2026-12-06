import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { contains } from "./contains";

describe("contains", () => {
  const disc = { center: { x: 1, y: 0, z: 0 }, radius: 0.5 };

  test("holds a point inside or on the rim", () => {
    assert.equal(contains(disc, { x: 1.2, y: 0, z: 0.1 }), true);
    assert.equal(contains(disc, { x: 1.5, y: 0, z: 0 }), true);
  });

  test("leaves out a point past the rim", () => {
    assert.equal(contains(disc, { x: 1.3, y: 0, z: 0.5 }), false);
  });
});
