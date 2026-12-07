import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import type { ILine } from "./ILine";
import { prepareAtHeight } from "./prepareAtHeight";

describe("prepareAtHeight", () => {
  test("interpolates along an inclined or vertical rope and clamps beyond its ends", () => {
    const sloped: ILine = {
      low: { x: 1, y: 0.5, z: 0 },
      high: { x: 4, y: 4.5, z: 0 },
      axis: { x: 0.6, y: 0.8, z: 0 },
      length: 5,
      floor: 0.5,
    };
    const at = prepareAtHeight(sloped);
    assert.ok(vclose(at(2.1), { x: 2.2, y: 2.1, z: 0 }, 1e-12));
    assert.ok(vclose(at(-2), sloped.low, 1e-12));
    assert.ok(vclose(at(10), sloped.high, 1e-12));
  });

  test("returns the midpoint at every height for a level rope", () => {
    const level: ILine = {
      low: { x: 2, y: 2.5, z: -1 },
      high: { x: 6, y: 2.5, z: 3 },
      axis: { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 },
      length: 4 * Math.SQRT2,
      floor: 0,
    };
    const at = prepareAtHeight(level);
    assert.ok(vclose(at(0), { x: 4, y: 2.5, z: 1 }, 1e-12));
    assert.ok(vclose(at(5), { x: 4, y: 2.5, z: 1 }, 1e-12));
  });
});
