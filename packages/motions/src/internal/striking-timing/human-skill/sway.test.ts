import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { resolve } from "./resolve";
import { sway } from "./sway";

describe("sway", () => {
  test("interpolates postural sway linearly on the balance axis from 1.6 (novice) to 1.0 (elite)", () => {
    const novice = resolve({ type: "continuous", p: 0 }, "seed");
    const middle = resolve(
      { type: "continuous", p: 0.1, axes: { balance: 0.5, timing: 1 } },
      "seed",
    );
    const elite = resolve({ type: "continuous", p: 1 }, "seed");

    assert.ok(nclose(sway(novice), 1.6, 1e-12));
    assert.ok(nclose(sway(middle), 1.3, 1e-12));
    assert.ok(nclose(sway(elite), 1.0, 1e-12));
  });
});
