import type {
  IAutoMovieControlRecord,
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieLandmarkSet,
  IAutoMovieWholeBodyLandmark,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { controlConvention } from "./controlConvention";

/** Landmarks at `indices` on one synthetic skin. */
function bind(...indices: number[]): IAutoMovieWholeBodyLandmark[] {
  const site: IAutoMovieDrawnSurfacePoint = {
    path: "hero",
    topology: `sha256:${"0".repeat(64)}`,
    corner: 0,
    barycentric: [1, 0, 0],
  };
  return indices.map(
    (index: number): IAutoMovieWholeBodyLandmark => ({ index, site }),
  );
}

describe("controlConvention", (): void => {
  test("records which whole-body landmark groups the pose pass drew", (): void => {
    function wholeBody(
      landmarks?: IAutoMovieWholeBodyLandmark[],
    ): IAutoMovieControlRecord.IConvention {
      return controlConvention("pose", null, {
        pose: "coco-wholebody",
        ...(landmarks === undefined ? {} : { landmarks }),
      });
    }
    function convention(
      landmarks: boolean,
      feet: boolean,
    ): IAutoMovieControlRecord.IConvention {
      return {
        pass: "pose",
        kind: "coco-wholebody",
        face: true,
        hands: true,
        landmarks,
        feet,
      };
    }
    assert.deepEqual(wholeBody(), convention(false, false));
    // Heels are bound but never drawn, so they mark no feet.
    assert.deepEqual(wholeBody(bind(19, 22)), convention(false, false));
    assert.deepEqual(wholeBody(bind(17)), convention(false, true));
    assert.deepEqual(wholeBody(bind(21)), convention(false, true));
    assert.deepEqual(wholeBody(bind(40)), convention(true, false));
    assert.deepEqual(wholeBody(bind(22, 90, 18)), convention(true, true));
  });

  test("records the subject's landmark set that the page drew", (): void => {
    const set: IAutoMovieLandmarkSet = {
      id: "arm-1",
      label: "Arm",
      points: [{ id: "base", source: [{ type: "joint", joint: "base", weight: 1 }] }],
      layers: [[{ type: "disc", at: "base", radius: 4, color: [1, 1, 1] }]],
    };
    assert.deepEqual(
      controlConvention("pose", null, { pose: "arm-1", landmarkSet: set }),
      { pass: "pose", kind: "landmarks", set },
    );
  });

  test("keeps the other pose presets free of landmark flags", (): void => {
    assert.deepEqual(
      controlConvention("pose", null, { landmarks: bind(17, 40) }),
      { pass: "pose", kind: "coco18", face: true, hands: true },
    );
    assert.deepEqual(
      controlConvention("pose", null, { pose: "bone-segments" }),
      { pass: "pose", kind: "bone-segments" },
    );
  });
});
