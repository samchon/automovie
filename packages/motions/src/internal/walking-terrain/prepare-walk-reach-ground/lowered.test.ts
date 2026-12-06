import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { ISide } from "./ISide";
import { lowered } from "./lowered";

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

test("lowers the leg's joint straight down by the drop", () => {
  assert.deepEqual(lowered(side(true, 1), 0.4), { x: 0.1, y: 0.5, z: -0.2 });
  assert.deepEqual(lowered(side(true, 1), 0), { x: 0.1, y: 0.9, z: -0.2 });
});
