import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareSurfaceSwimPhase } from "./prepareSurfaceSwimPhase";

describe("prepareSurfaceSwimPhase", () => {
  const period: number = 1.4;

  test("reads a second as its share of the cycle", () => {
    const phase = prepareSurfaceSwimPhase(period);
    assert.equal(phase(0), 0);
    assert.ok(nclose(phase(period / 2), 0.5, 1e-12));
    assert.ok(nclose(phase(period / 4), 0.25, 1e-12));
  });

  test("wraps whole cycles, before the start too, into [0, 1)", () => {
    const phase = prepareSurfaceSwimPhase(period);
    assert.ok(nclose(phase(3 * period + period / 4), 0.25, 1e-12));
    assert.ok(nclose(phase(-period / 4), 0.75, 1e-12));
    for (let t = -5; t <= 5; t += 0.07) {
      const u: number = phase(t);
      assert.ok(u >= 0 && u < 1, `${t}`);
    }
  });

  test("shifts by the offset as a ratio of the cycle, whole offsets folding away", () => {
    const base = prepareSurfaceSwimPhase(period);
    const shifted = prepareSurfaceSwimPhase(period, 0.25);
    const folded = prepareSurfaceSwimPhase(period, 1.25);
    for (const t of [0, 0.3, 0.9, 2.2]) {
      assert.ok(nclose(shifted(t), base(t + period / 4), 1e-12), `${t}`);
      assert.ok(nclose(folded(t), shifted(t), 1e-12), `${t}`);
    }
  });
});
