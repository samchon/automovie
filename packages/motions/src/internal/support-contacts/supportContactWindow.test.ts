import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { supportContactWindow } from "./supportContactWindow";

describe("supportContactWindow", (): void => {
  test("bears a knee through its lower leg, the front through the back, and any other part as itself", (): void => {
    const cases: [IAutoMovieMotionHumanSupport.Part, string][] = [
      ["leftKnee", "leftLowerLeg"],
      ["rightKnee", "rightLowerLeg"],
      ["front", "back"],
      ["back", "back"],
      ["seat", "seat"],
      ["leftFoot", "leftFoot"],
      ["rightHand", "rightHand"],
    ];
    for (const [part, window] of cases) assert.equal(supportContactWindow(part), window);
  });
});
