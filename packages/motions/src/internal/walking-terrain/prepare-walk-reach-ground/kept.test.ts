import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { ISide } from "./ISide";
import { kept } from "./kept";

function side(bearing: boolean, weight: number): ISide {
  return {
    joint: { x: 0.1, y: 0.9, z: -0.2 },
    weight,
    named: undefined,
    bearing,
    stance: () => {
      throw new Error("not read");
    },
    pitch: undefined,
  };
}

test("solves a leg sharing the weight both without and with its share", () => {
  assert.deepEqual(kept(side(true, 0.4)), [false, true]);
});

test("solves a leg bearing all or none of the weight once, as it bears", () => {
  assert.deepEqual(kept(side(true, 1)), [true]);
  assert.deepEqual(kept(side(false, 0.4)), [false]);
});
