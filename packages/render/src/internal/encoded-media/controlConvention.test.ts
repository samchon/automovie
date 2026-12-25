import type {
  IAutoMovieInspectionPass,
  IAutoMovieLandmarkSet,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { describeRenderPasses } from "../render-passes/describeRenderPasses";
import { controlConvention } from "./controlConvention";

const POSE: IAutoMovieInspectionPass = describeRenderPasses().find(({ id }) => id === "pose")!;

describe("controlConvention", (): void => {
  test("records the landmark set that the page drew, and an empty one where no body has it", (): void => {
    const set: IAutoMovieLandmarkSet = {
      id: "arm-1",
      label: "Arm",
      points: [{ id: "base", source: [{ type: "joint", joint: "base", weight: 1 }] }],
      layers: [[{ type: "disc", at: "base", radius: 4, color: [1, 1, 1] }]],
    };
    assert.deepEqual(
      controlConvention(POSE, { values: { keypoints: "arm-1" }, landmarkSet: set }),
      { pass: "pose", kind: "landmarks", set },
    );
    assert.deepEqual(
      controlConvention(POSE, { values: { keypoints: "arm-1" } }),
      { pass: "pose", kind: "landmarks", set: { id: "arm-1", label: "arm-1", points: [], layers: [] } },
    );
    assert.deepEqual(
      controlConvention(POSE, { values: { keypoints: "bone-segments" } }),
      { pass: "pose", kind: "bone-segments" },
    );
  });
});
