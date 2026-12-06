import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareHumanStrokeAt } from "./prepareHumanStrokeAt";

describe("prepareHumanStrokeAt", () => {
  const clock = {
    bounds: [1.0, 2.0, 4.0],
    amplitudes: [0.8, 0.5],
    variations: [],
  };
  const at = prepareHumanStrokeAt(clock);

  test("clamps to zero swing at both ends of the window and peaks at each cycle's midpoint", () => {
    assert.deepEqual(at(0.5), { amplitude: 0.8, ratio: 0, swing: 0 });
    assert.deepEqual(at(1.0), { amplitude: 0.8, ratio: 0, swing: 0 });

    const firstApex = at(1.5);
    assert.equal(firstApex.amplitude, 0.8);
    assert.ok(nclose(firstApex.ratio, 0.5, 1e-12));
    assert.ok(nclose(firstApex.swing, 0.8, 1e-12));

    const boundary = at(2.0);
    assert.equal(boundary.amplitude, 0.5);
    assert.equal(boundary.ratio, 0);
    assert.equal(boundary.swing, 0);

    const secondApex = at(3.0);
    assert.equal(secondApex.amplitude, 0.5);
    assert.ok(nclose(secondApex.ratio, 0.5, 1e-12));
    assert.ok(nclose(secondApex.swing, 0.5, 1e-12));

    assert.deepEqual(at(4.0), { amplitude: 0.5, ratio: 1, swing: 0 });
    assert.deepEqual(at(5.0), { amplitude: 0.5, ratio: 1, swing: 0 });
  });
});
