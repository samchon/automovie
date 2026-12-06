import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { refusal } from "./refusal";

describe("refusal", () => {
  test("refuses the window term with no feasible set and the window fix", () => {
    const refused: AutoMovieMotionHumanRefusal = refusal(
      "window.end",
      12,
      "the window ends after the film",
    );
    assert.equal(refused.kind, "parameter");
    assert.equal(refused.axis, "window.end");
    assert.equal(refused.value, 12);
    assert.equal(refused.feasible, null);
    assert.equal(refused.reason, "the window ends after the film");
    assert.equal(
      refused.fix,
      "give a window inside the film over the performance's own performers",
    );
  });
});
