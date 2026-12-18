import type {
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieWholeBodyLandmark,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkPoseLandmarks } from "./checkPoseLandmarks";

/** A synthetic skin point; the check reads only its path. */
function site(path: string): IAutoMovieDrawnSurfacePoint {
  return {
    path,
    topology: `sha256:${"0".repeat(64)}`,
    corner: 0,
    barycentric: [1, 0, 0],
  };
}

describe("checkPoseLandmarks", (): void => {
  test("admits the feet and the inner face, once per skin", (): void => {
    const landmarks: IAutoMovieWholeBodyLandmark[] = [
      17, 18, 19, 20, 21, 22, 40, 62, 90,
    ].map((index: number): IAutoMovieWholeBodyLandmark => ({
      index,
      site: site("hero"),
    }));
    checkPoseLandmarks([
      ...landmarks,
      { index: 62, site: site("extra") },
    ]);
  });

  test("refuses the jaw contour, indices outside the binding and repeats", (): void => {
    assert.throws(
      (): void => checkPoseLandmarks([{ index: 23, site: site("hero") }]),
      /jaw contour index 23/u,
    );
    assert.throws(
      (): void => checkPoseLandmarks([{ index: 39, site: site("hero") }]),
      /jaw contour index 39/u,
    );
    for (const index of [16, 91, 40.5])
      assert.throws(
        (): void => checkPoseLandmarks([{ index, site: site("hero") }]),
        /bind 17 to 22 or 40 to 90/u,
      );
    assert.throws(
      (): void =>
        checkPoseLandmarks([
          { index: 48, site: site("hero") },
          { index: 48, site: site("hero") },
        ]),
      /index 48 on "hero" a second time/u,
    );
  });
});
