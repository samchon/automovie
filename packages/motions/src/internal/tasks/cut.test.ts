import { assert, describe, test } from "../../../../../test/src/support/unit";
import { cut } from "./cut";

describe("cut", () => {
  test("declares an inertialized interrupt from relax to end with the 0.3 s deliberate blend", () => {
    assert.deepEqual(cut(), {
      window: { start: "relax", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.3,
    });
  });
});
