import { prepareScatter } from "./prepareScatter";

import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("scatters in proportion to the distance and against the duration", () => {
  const scatter = prepareScatter(motionActionContext.skill(0.5, "unit"));
  const base: number = scatter(0.4, 0.2);
  assert.ok(base > 0);
  assert.ok(Math.abs(scatter(0.8, 0.2) - 2 * base) < 1e-15);
  assert.ok(Math.abs(scatter(0.4, 0.4) - base / 2) < 1e-15);
  assert.equal(scatter(0, 0.2), 0);
});

test("scatters less as path skill grows", () => {
  const at = (p: number): number => prepareScatter(motionActionContext.skill(p, "unit"))(1, 1);
  assert.ok(at(1) < at(0.5) && at(0.5) < at(0));
});
