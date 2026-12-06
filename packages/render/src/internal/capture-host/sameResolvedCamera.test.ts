import type { IAutoMovieInspectionCamera } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameResolvedCamera } from "./sameResolvedCamera";

describe("sameResolvedCamera", (): void => {
  const CAMERA: IAutoMovieInspectionCamera = {
    view: "front",
    projection: "perspective",
    position: { x: 0, y: 1.5, z: 5 },
    target: { x: 0, y: 1, z: 0 },
    up: { x: 0, y: 1, z: 0 },
    fovDeg: 45,
    metresPerPixel: null,
    near: 0.1,
    far: 100,
  };

  test("matches equal texts, recorded or not", (): void => {
    assert.equal(sameResolvedCamera("film", "film"), true);
  });

  test("matches recorded cameras named by different view texts", (): void => {
    assert.equal(
      sameResolvedCamera(
        JSON.stringify(CAMERA),
        JSON.stringify({ ...CAMERA, view: "orbit:0,10" }),
      ),
      true,
    );
  });

  test("refuses differing settings and unequal texts that are not recorded cameras", (): void => {
    assert.equal(
      sameResolvedCamera(
        JSON.stringify(CAMERA),
        JSON.stringify({ ...CAMERA, fovDeg: 30 }),
      ),
      false,
    );
    assert.equal(sameResolvedCamera("film", "top"), false);
    assert.equal(sameResolvedCamera("film", JSON.stringify(CAMERA)), false);
  });
});
