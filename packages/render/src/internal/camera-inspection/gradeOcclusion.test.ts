import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCameraInspection } from "@automovie/interface";

import { gradeOcclusion } from "./gradeOcclusion";

describe("gradeOcclusion", (): void => {
  /** The grade of a subject of which `visible` of `isolated` pixels remain. */
  function grade(isolated: number, visible: number, maxOcclusionRatio: number): IAutoMovieCameraInspection.IOcclusion {
    return gradeOcclusion({ framing: "possible", maxOcclusionRatio, pixels: { isolated, visible } }).occlusion;
  }

  test("passes a loss equal to the limit and tells the lost share above it", (): void => {
    assert.equal(grade(100, 75, 0.25).status, "within-limit");
    const exceeded: IAutoMovieCameraInspection.IOcclusion = grade(100, 75, 0.2);
    assert.ok(exceeded.status === "above-limit", exceeded.status);
    assert.equal(exceeded.ratio, 0.25);
  });

  test("tells a subject without pixels from counts that contradict each other", (): void => {
    assert.equal(grade(0, 0, 0).status, "no-target-pixels");
    assert.throws((): unknown => grade(20, 21, 0), /inconsistent pixel counts/u);
  });
});
