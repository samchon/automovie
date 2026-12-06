import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refuseHumanTether } from "./refuseHumanTether";

describe("refuseHumanTether", () => {
  test("refuses the tether parameter with the line fix", () => {
    const refusal: AutoMovieMotionHumanRefusal = refuseHumanTether(
      "lineOut",
      -0.5,
      "the line cannot be paid out negatively",
    );
    assert.equal(refusal.kind, "parameter");
    assert.equal(refusal.axis, "lineOut");
    assert.equal(refusal.value, -0.5);
    assert.equal(refusal.reason, "the line cannot be paid out negatively");
    assert.equal(refusal.fix, "declare the line between existing props' points with line out");
  });
});
