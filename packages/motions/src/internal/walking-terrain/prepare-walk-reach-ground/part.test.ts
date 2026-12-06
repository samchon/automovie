import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { ISide } from "./ISide";
import { part } from "./part";

function side(bearing: boolean, weight: number): ISide {
  return {
    joint: { x: 0, y: 0.9, z: 0 },
    weight,
    named: undefined,
    bearing,
    stance: () => {
      throw new Error("not read");
    },
    pitch: undefined,
  };
}

test("splits a bearing leg's lowering by its share of the weight", () => {
  assert.equal(part(side(true, 0.25), true), 0.25);
  assert.equal(part(side(true, 0.25), false), 0.75);
});

test("takes the whole lowering on a leg bearing it all or none", () => {
  assert.equal(part(side(true, 1), true), 1);
  assert.equal(part(side(true, 1), false), 1);
  assert.equal(part(side(false, 0.25), true), 1);
  assert.equal(part(side(false, 0.25), false), 1);
});
