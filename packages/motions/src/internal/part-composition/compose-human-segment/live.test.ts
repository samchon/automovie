import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IInput } from "./IInput";
import { live } from "./live";

test("live", async (t) => {
  function input(spans: IInput["spans"]): IInput {
    return {
      own: false,
      spans,
      sample: () => {
        throw new Error("live reads no frame");
      },
    };
  }

  await t.test("reads an input inside a half-open span", () => {
    const read = input([{ start: 1, end: 2 }]);
    assert.equal(live(read, 1), true);
    assert.equal(live(read, 1.999), true);
    assert.equal(live(read, 2), false);
    assert.equal(live(read, 0.999), false);
  });

  await t.test("reads an input in any of its spans and none without one", () => {
    assert.equal(live(input([{ start: 0, end: 1 }, { start: 3, end: 4 }]), 3.5), true);
    assert.equal(live(input([]), 0), false);
  });
});
