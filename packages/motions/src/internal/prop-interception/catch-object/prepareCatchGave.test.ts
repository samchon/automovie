import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareCatchGave } from "./prepareCatchGave";

test("starts at none of the give and ends at all of it for any meeting speed", () => {
  for (const lead of [0, 0.5, 1, 2, 3]) {
    const gave = prepareCatchGave(lead);
    assert.equal(gave(0), 0);
    assert.ok(Math.abs(gave(1) - 1) < 1e-12, `lead ${lead}`);
  }
});

test("leaves at the meeting speed and comes to rest at the end", () => {
  const h: number = 1e-6;
  for (const lead of [0, 0.5, 2, 3]) {
    const gave = prepareCatchGave(lead);
    assert.ok(Math.abs(gave(h) / h - lead) < 1e-5, `initial slope for lead ${lead}`);
    assert.ok(Math.abs((gave(1) - gave(1 - h)) / h) < 1e-5, `final slope for lead ${lead}`);
  }
});

test("decelerates constantly as 2u - u² when the meeting speed is the give's own", () => {
  const gave = prepareCatchGave(2);
  for (const u of [0.25, 0.5, 0.75])
    assert.ok(Math.abs(gave(u) - (2 * u - u * u)) < 1e-12, `u ${u}`);
});
