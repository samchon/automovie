import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { refuseHumanFrameSide } from "./refuseHumanFrameSide";
import { isHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

describe("refuseHumanFrameSide", () => {
  test("refuses a place without a side, since one limb takes it", () => {
    const refusal: HumanMotionAbort | undefined = refuseHumanFrameSide({ type: "place", name: "shoulder" });
    assert.ok(isHumanMotionAbort(refusal));
    assert.equal(refusal.axis, "target.side");
    assert.equal(refusal.value, "shoulder");
  });

  test("admits a leg only on a hang, and an arm anywhere", () => {
    assert.equal(refuseHumanFrameSide({ type: "place", name: "hang", side: "left", limb: "leg" }), undefined);
    assert.equal(refuseHumanFrameSide({ type: "place", name: "shoulder", side: "left", limb: "arm" }), undefined);
    assert.equal(refuseHumanFrameSide({ type: "place", name: "shoulder", side: "left", limb: "leg" })?.axis, "target.limb");
  });
});
