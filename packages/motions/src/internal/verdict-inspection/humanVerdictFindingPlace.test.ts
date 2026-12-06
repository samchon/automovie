import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanVerdictFindingPlace } from "./humanVerdictFindingPlace";

const FINDING: IAutoMovieMotionHumanVerdicts.IFinding = {
  check: "floor",
  subject: "ann",
  act: "kneel",
  instance: 2,
  value: 0.004,
  limit: 0.002,
  time: 1.5,
  where: "leftFoot",
};

describe("humanVerdictFindingPlace", () => {
  test("names the act and its instance, or nothing for a finding outside any act", () => {
    assert.equal(humanVerdictFindingPlace(FINDING), ".kneel#2");
    assert.equal(humanVerdictFindingPlace({ ...FINDING, act: "" }), "");
  });
});
