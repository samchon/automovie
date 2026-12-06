import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameCaptureOutputGrid } from "./sameCaptureOutputGrid";

describe("sameCaptureOutputGrid", (): void => {
  test("matches two samples of one zero-origin frame grid", (): void => {
    assert.equal(
      sameCaptureOutputGrid(
        { filmTime: 0.5, outputFrame: 2 },
        { filmTime: 1, outputFrame: 4 },
      ),
      true,
    );
    // Two rounded NTSC frame instants still share the 30000/1001 grid.
    assert.equal(
      sameCaptureOutputGrid(
        { filmTime: 1001 / 30_000, outputFrame: 1 },
        { filmTime: 7 * (1001 / 30_000), outputFrame: 7 },
      ),
      true,
    );
  });

  test("refuses samples of different grids", (): void => {
    assert.equal(
      sameCaptureOutputGrid(
        { filmTime: 0.5, outputFrame: 2 },
        { filmTime: 1, outputFrame: 5 },
      ),
      false,
    );
  });

  test("refuses a sample without an output frame", (): void => {
    assert.equal(
      sameCaptureOutputGrid({ filmTime: 0.5 }, { filmTime: 1, outputFrame: 4 }),
      false,
    );
    assert.equal(
      sameCaptureOutputGrid({ filmTime: 0.5, outputFrame: 2 }, { filmTime: 1 }),
      false,
    );
  });
});
