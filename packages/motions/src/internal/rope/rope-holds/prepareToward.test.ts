import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { UP } from "../../reference-frames/UP";
import type { ILine } from "../rope-line/ILine";
import { prepareToward } from "./prepareToward";

describe("prepareToward", () => {
  const verticalLine: ILine = {
    low: { x: 2, y: 0, z: 1 },
    high: { x: 2, y: 4, z: 1 },
    axis: { x: 0, y: 1, z: 0 },
    length: 4,
    floor: 0,
  };

  test("projects perpendicular to the rope axis and normalizes", () => {
    const toward = prepareToward(verticalLine);
    assert.ok(vclose(toward({ x: 5, y: 2.7, z: 5 }), { x: 0.6, y: 0, z: 0.8 }, 1e-12));
  });

  test("falls back to UP when the point lies on the rope line", () => {
    const toward = prepareToward(verticalLine);
    assert.deepEqual(toward({ x: 2, y: 1.8, z: 1 }), UP);
  });
});
