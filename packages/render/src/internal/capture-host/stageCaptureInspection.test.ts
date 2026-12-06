import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import type { ICaptureStage } from "./ICaptureStage";
import { stageCaptureInspection } from "./stageCaptureInspection";

describe("stageCaptureInspection", (): void => {
  /** The default inspection with one hide and one colour of its own. */
  const INSPECTION: IAutoMovieInspectionRequest = {
    ...parseInspectionRequest((): undefined => undefined),
    hide: ["fog"],
    color: [{ pattern: "hero", color: 0xff0000 }],
  };

  const STAGE: Pick<ICaptureStage, "hide" | "color"> = {
    hide: ["fog", "roof"],
    color: [
      { pattern: "frame", color: 0x00ff00 },
      { pattern: "hero", color: 0xff0000 },
    ],
  };

  test("sets the cell's pass and selection parts without a stage", (): void => {
    const staged: IAutoMovieInspectionRequest = stageCaptureInspection(
      INSPECTION,
      "depth",
      { kind: "alone", unit: "arm", parts: ["arm/**"] },
      null,
    );
    assert.deepEqual(staged, { ...INSPECTION, shade: "depth", parts: ["arm/**"] });
  });

  test("takes the stage's hides and colours on a colour pass", (): void => {
    const staged: IAutoMovieInspectionRequest = stageCaptureInspection(
      INSPECTION,
      "clay",
      { kind: "whole", parts: [] },
      STAGE,
    );
    assert.deepEqual(staged.hide, ["fog", "roof"]);
    assert.deepEqual(staged.color, STAGE.color);
    assert.notEqual(staged.hide, STAGE.hide);
  });

  test("keeps the request's own colours on a pass that draws none", (): void => {
    const staged: IAutoMovieInspectionRequest = stageCaptureInspection(
      INSPECTION,
      "normal",
      { kind: "whole", parts: [] },
      STAGE,
    );
    assert.deepEqual(staged.hide, ["fog", "roof"]);
    assert.equal(staged.color, INSPECTION.color);
  });
});
