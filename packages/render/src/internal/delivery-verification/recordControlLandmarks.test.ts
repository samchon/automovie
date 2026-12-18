import type {
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieWholeBodyLandmark,
  IAutoMovieWholeBodyLandmarkState,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { recordControlLandmarks } from "./recordControlLandmarks";

/** A synthetic skin point; the record reads only its path. */
function site(path: string): IAutoMovieDrawnSurfacePoint {
  return {
    path,
    topology: `sha256:${"0".repeat(64)}`,
    corner: 0,
    barycentric: [1, 0, 0],
  };
}

describe("recordControlLandmarks", (): void => {
  test("counts each landmark's frames per state in binding order", (): void => {
    const landmarks: IAutoMovieWholeBodyLandmark[] = [
      { index: 48, site: site("hero") },
      { index: 19, site: site("hero") },
      { index: 48, site: site("second") },
    ];
    function frame(
      ...states: IAutoMovieWholeBodyLandmarkState["state"][]
    ): IAutoMovieWholeBodyLandmarkState[] {
      return states.map(
        (
          state: IAutoMovieWholeBodyLandmarkState["state"],
          order: number,
        ): IAutoMovieWholeBodyLandmarkState => ({
          index: landmarks[order]!.index,
          path: landmarks[order]!.site.path,
          state,
        }),
      );
    }
    assert.deepEqual(
      recordControlLandmarks(landmarks, [
        frame("drawn", "undrawn", "unavailable"),
        frame("hidden", "undrawn", "drawn"),
        frame("drawn", "undrawn", "drawn"),
      ]),
      [
        { index: 48, path: "hero", drawn: 2, hidden: 1, unavailable: 0, undrawn: 0 },
        { index: 19, path: "hero", drawn: 0, hidden: 0, unavailable: 0, undrawn: 3 },
        { index: 48, path: "second", drawn: 2, hidden: 0, unavailable: 1, undrawn: 0 },
      ],
    );
  });

  test("records zero frames for a film with none", (): void => {
    assert.deepEqual(
      recordControlLandmarks([{ index: 17, site: site("hero") }], []),
      [{ index: 17, path: "hero", drawn: 0, hidden: 0, unavailable: 0, undrawn: 0 }],
    );
  });
});
