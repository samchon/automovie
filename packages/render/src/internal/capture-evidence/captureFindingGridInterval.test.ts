import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureFindingGridInterval } from "./captureFindingGridInterval";

describe("captureFindingGridInterval", (): void => {
  test("spans output frames on the anchor's grid, widened by two relative epsilons", (): void => {
    // Frame 4 at 1 s puts the grid at 4 fps: frames 2..6 span 0.5 to 1.5 s.
    const interval: IAutoMovieInspectionDiagnostics.IInterval =
      captureFindingGridInterval({ filmTime: 1, outputFrame: 4 }, 2, 6);
    assert.equal(interval.start, 0.5 - Number.EPSILON);
    assert.equal(interval.end, 1.5 + 3 * Number.EPSILON);
  });

  test("starts exactly at zero for the first frame", (): void => {
    assert.deepEqual(
      captureFindingGridInterval({ filmTime: 1, outputFrame: 4 }, 0, 0),
      { start: 0, end: 0 },
    );
  });
});
