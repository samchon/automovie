import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { SURFACE_SWIM_CYCLE_PULL } from "../SURFACE_SWIM_CYCLE_PULL";
import { SURFACE_SWIM_CYCLE_ROLL } from "../SURFACE_SWIM_CYCLE_ROLL";
import { prepareSurfaceSwimRoll } from "./prepareSurfaceSwimRoll";

describe("prepareSurfaceSwimRoll", () => {
  const period: number = 1.4;
  /** The right arm's mid recovery, halfway through the part after the pull. */
  const recovered: number = (1 + SURFACE_SWIM_CYCLE_PULL) / 2;

  test("rolls fully toward the right at the right arm's mid recovery and fully left half a cycle away", () => {
    const roll = prepareSurfaceSwimRoll(period);
    assert.ok(nclose(roll(recovered * period), -SURFACE_SWIM_CYCLE_ROLL, 1e-9));
    assert.ok(nclose(roll((recovered - 0.5) * period), SURFACE_SWIM_CYCLE_ROLL, 1e-9));
  });

  test("passes level a quarter cycle from either extreme", () => {
    const roll = prepareSurfaceSwimRoll(period);
    assert.ok(nclose(roll((recovered - 0.25) * period), 0, 1e-9));
    assert.ok(nclose(roll((recovered + 0.25) * period), 0, 1e-9));
  });

  test("repeats every cycle and never exceeds the extreme", () => {
    const roll = prepareSurfaceSwimRoll(period);
    for (let t = 0; t < 3 * period; t += 0.05) {
      assert.ok(nclose(roll(t + period), roll(t), 1e-9), `${t}`);
      assert.ok(Math.abs(roll(t)) <= SURFACE_SWIM_CYCLE_ROLL + 1e-12, `${t}`);
    }
  });
});
