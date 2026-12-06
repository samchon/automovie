import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HANDOFF } from "./HANDOFF";
import { prepareRunning } from "./prepareRunning";

test("prepareRunning", async (t) => {
  const runs = prepareRunning({ entryTime: 1, end: 3 });

  await t.test("runs from its entry up to, not at, its end", () => {
    assert.equal(runs(0.999, undefined), false);
    assert.equal(runs(1, undefined), true);
    assert.equal(runs(2.999, undefined), true);
    assert.equal(runs(3, undefined), false);
  });

  await t.test("runs at its end for the entry it hands its channels to", () => {
    assert.equal(runs(3, 3), true);
    assert.equal(runs(3 + HANDOFF / 2, 3 + HANDOFF / 2), true);
  });

  await t.test("runs at no entry other than the read second or past the handoff", () => {
    assert.equal(runs(3, 2.5), false);
    assert.equal(runs(3 + 2 * HANDOFF, 3 + 2 * HANDOFF), false);
  });
});
