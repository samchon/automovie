import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refuseHumanFramePlaceLeg } from "./refuseHumanFramePlaceLeg";

describe("refuseHumanFramePlaceLeg", () => {
  test("refuses the leg on the limb axis and names the place that refused it", () => {
    const refusal = refuseHumanFramePlaceLeg({ type: "place", name: "lap", side: "right", limb: "leg" });
    assert.equal(refusal.kind, "parameter");
    assert.equal(refusal.axis, "target.limb");
    assert.equal(refusal.value, "leg");
    assert.match(refusal.reason, /the place is lap$/);
  });
});
