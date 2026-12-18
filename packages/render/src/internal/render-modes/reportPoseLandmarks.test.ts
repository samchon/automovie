import type {
  IAutoMovieTrackedPoint,
  IAutoMovieWholeBodyLandmarkState,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IPoseFigure } from "./IPoseFigure";
import { reportPoseLandmarks } from "./reportPoseLandmarks";

/** A placed point in `state`; the report reads only its state and pixel. */
function point(
  state: IAutoMovieTrackedPoint.IPlaced["state"],
  pixel: IAutoMovieTrackedPoint.IPixel | null = { x: 4, y: 4 },
): IAutoMovieTrackedPoint {
  return { state, pixel, depth: 1, point: { x: 0, y: 0, z: 0 } };
}

/** A figure whose skeleton deforms the skins named. */
function figure(...skins: string[]): IPoseFigure {
  return { bones: new Map(), handedness: 1, skins: new Set(skins) };
}

describe("reportPoseLandmarks", (): void => {
  test("states each landmark in binding order by how the pass drew it", (): void => {
    const landmarks: AutoMovieRenderInspection.IPlacedLandmark[] = [
      { index: 19, path: "hero", point: point("visible") },
      { index: 17, path: "hero", point: point("visible") },
      { index: 21, path: "hero", point: point("visible") },
      { index: 40, path: "hero", point: point("visible") },
      { index: 41, path: "hero", point: point("occluded") },
      { index: 42, path: "hero", point: point("unresolved") },
      { index: 43, path: "hero", point: point("offscreen", null) },
      { index: 44, path: "hero", point: { state: "ended" } },
      { index: 45, path: "hero", point: point("visible", null) },
      { index: 46, path: "extra", point: point("visible") },
      { index: 47, path: "second", point: point("visible") },
    ];
    const states: IAutoMovieWholeBodyLandmarkState[] = reportPoseLandmarks(
      landmarks,
      [figure("hero"), figure("second")],
      [{ toes: [{ x: 1, y: 2 }, null], face: [] }, null],
    );
    assert.deepEqual(
      states.map(
        ({ index, path, state }: IAutoMovieWholeBodyLandmarkState): string =>
          `${index}:${path}:${state}`,
      ),
      [
        // A heel is bound but never drawn.
        "19:hero:undrawn",
        // The left toe keypoint was placed; the right one was not.
        "17:hero:drawn",
        "21:hero:unavailable",
        "40:hero:drawn",
        "41:hero:hidden",
        "42:hero:hidden",
        "43:hero:unavailable",
        "44:hero:unavailable",
        // Visible yet not in front of the camera has no pixel to draw.
        "45:hero:unavailable",
        // No figure's skeleton deforms the skin.
        "46:extra:unavailable",
        "47:second:drawn",
      ],
    );
  });

  test("leaves a heel undrawn even on a skin no figure owns", (): void => {
    assert.deepEqual(
      reportPoseLandmarks(
        [{ index: 22, path: "prop", point: point("visible") }],
        [],
        [],
      ),
      [{ index: 22, path: "prop", state: "undrawn" }],
    );
  });
});
