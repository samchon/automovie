import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refuseHumanFrameSide } from "./refuseHumanFrameSide";

describe("refuseHumanFrameSide", () => {
  test("refuses a place without a side, since one limb takes it", () => {
    const refusal: AutoMovieMotionHumanRefusal | undefined = refuseHumanFrameSide({ type: "place", name: "shoulder" });
    assert.ok(refusal instanceof AutoMovieMotionHumanRefusal);
    assert.equal(refusal.axis, "target.side");
    assert.equal(refusal.value, "shoulder");
  });

  test("admits a leg only on a hang, and an arm anywhere", () => {
    assert.equal(refuseHumanFrameSide({ type: "place", name: "hang", side: "left", limb: "leg" }), undefined);
    assert.equal(refuseHumanFrameSide({ type: "place", name: "shoulder", side: "left", limb: "arm" }), undefined);
    assert.equal(refuseHumanFrameSide({ type: "place", name: "shoulder", side: "left", limb: "leg" })?.axis, "target.limb");
  });
});
