import type { IAutoMovieInspectionDiagnostics, IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanVerdictFinding } from "./humanVerdictFinding";

const FINDING: IAutoMovieMotionHumanVerdicts.IFinding = {
  check: "floor",
  subject: "ann",
  act: "kneel",
  instance: 2,
  value: 0.0045,
  limit: 0.002,
  time: 1.5,
  where: "leftFoot",
};

describe("humanVerdictFinding", () => {
  test("reports a measured excess in millimetres, ranked by its value", () => {
    const finding: IAutoMovieInspectionDiagnostics.IFinding = humanVerdictFinding({
      paths: ["/cast/ann"],
      worst: FINDING,
      faults: [],
    });
    assert.equal(finding.check, "human-floor");
    assert.equal(finding.code, "floor-exceeded");
    assert.equal(finding.key, "ann");
    assert.equal(finding.message, "ann.kneel#2 floor 4.5 mm over 2.0 mm at 1.500 s (leftFoot)");
    assert.equal(finding.witness.rank, 0.0045);
  });

  test("ranks timing by its fault count and lists every fault", () => {
    const finding: IAutoMovieInspectionDiagnostics.IFinding = humanVerdictFinding({
      paths: ["/cast/ann"],
      worst: { ...FINDING, check: "timing", value: 0, limit: 0 },
      faults: ["late cue", "early release"],
    });
    assert.equal(finding.code, "timing-faulty");
    assert.equal(finding.message, "ann timing: late cue; early release");
    assert.equal(finding.witness.rank, 2);
  });

  test("ranks an infinitely out-of-range angle at the largest finite number", () => {
    const finding: IAutoMovieInspectionDiagnostics.IFinding = humanVerdictFinding({
      paths: [],
      worst: { ...FINDING, check: "range", value: Infinity, limit: 5 },
      faults: [],
    });
    assert.equal(finding.witness.rank, Number.MAX_VALUE);
  });
});
