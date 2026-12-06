import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createCollisionFinding } from "./createCollisionFinding";

describe("createCollisionFinding", (): void => {
  test("writes a confirmed placed-frame penetration as an error with its depth and limit", (): void => {
    const point = { x: 1, y: 2, z: 3 };
    const finding: IAutoMovieInspectionDiagnostics.IFinding = createCollisionFinding(
      "hero|table",
      ["hero", "table"],
      "frame",
      true,
      -0.004,
      0.001,
      point,
      { time: { filmTime: 1.5 } },
    );
    assert.deepEqual(finding, {
      check: "collision",
      key: "hero|table",
      paths: ["hero", "table"],
      code: "scene-penetration",
      category: "error",
      confidence: "confirmed",
      message: "Displayed geometry penetrates another part.",
      witness: {
        time: { filmTime: 1.5 },
        point: { x: 1, y: 2, z: 3 },
        rank: 0.004,
        measurements: [{ name: "separation", value: -0.004, unit: "m", limit: -0.001 }],
      },
    });
    assert.notEqual(finding.witness?.point, point);
  });

  test("writes a bounds-only swept candidate as a warning with no point, rank or measurement", (): void => {
    const interval: IAutoMovieInspectionDiagnostics.IInterval = { start: 0.5, end: 0.75 };
    assert.deepEqual(
      createCollisionFinding("a|b", ["a", "b"], "sweep", false, null, 0.001, null, { time: { filmTime: 0.5 }, interval }),
      {
        check: "collision",
        key: "a|b",
        paths: ["a", "b"],
        code: "swept-penetration",
        category: "warning",
        confidence: "candidate",
        message: "The available geometry suggests overlap.",
        witness: { time: { filmTime: 0.5 }, interval },
      },
    );
  });

  test("ranks a measured gap at zero and a penetration by its depth", (): void => {
    const rank = (separation: number): number | undefined =>
      createCollisionFinding("k", [], "frame", false, separation, 0, null, { time: { filmTime: 0 } }).witness?.rank;
    assert.equal(rank(0.01), 0);
    assert.equal(rank(0), 0);
    assert.equal(rank(-0.02), 0.02);
  });
});
