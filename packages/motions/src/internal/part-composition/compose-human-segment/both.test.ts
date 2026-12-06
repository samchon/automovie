import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { both } from "./both";

test("both", async (t) => {
  await t.test("keeps the larger minimum and the smaller maximum", () => {
    assert.deepEqual(
      both({ minimum: -30, maximum: 90 }, { minimum: -10, maximum: 120 }),
      { minimum: -10, maximum: 90 },
    );
  });

  await t.test("is symmetric in its ranges", () => {
    const a = { minimum: 5, maximum: 40 };
    const b = { minimum: -20, maximum: 25 };
    assert.deepEqual(both(a, b), both(b, a));
  });

  await t.test("leaves disjoint ranges empty rather than swapping them", () => {
    assert.deepEqual(
      both({ minimum: 0, maximum: 10 }, { minimum: 20, maximum: 30 }),
      { minimum: 20, maximum: 10 },
    );
  });
});
