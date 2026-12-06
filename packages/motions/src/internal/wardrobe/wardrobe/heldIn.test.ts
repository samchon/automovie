import {
  assert,
  describe,
  test,
} from "../../../../../../tooling/test-runner/src/support/unit";
import { heldIn } from "./heldIn";

describe("heldIn", () => {
  test("reads the prop the named hand holds at the entry", () => {
    assert.equal(heldIn({ holds: { left: "jacket" } }, "left"), "jacket");
    assert.equal(heldIn({ holds: { left: "jacket" } }, "right"), undefined);
    assert.equal(heldIn({ holds: { right: "hat" } }, "right"), "hat");
    assert.equal(heldIn({ holds: {} }, "left"), undefined);
  });
});
