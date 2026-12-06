import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IBout } from "./IBout";
import { prepareEnvelope } from "./prepareEnvelope";

function bout(drive: (t: number) => number): IBout {
  return { start: 0, end: 1, recovery: 1, drive };
}

test("takes the hardest bout at each second and rests at zero without bouts", () => {
  const envelope = prepareEnvelope([bout((t) => t), bout((t) => 1 - t)]);
  assert.equal(envelope(0.25), 0.75);
  assert.equal(envelope(0.5), 0.5);
  assert.equal(envelope(0.75), 0.75);
  assert.equal(prepareEnvelope([])(3), 0);
  assert.equal(prepareEnvelope([bout(() => -1)])(0), 0);
});
