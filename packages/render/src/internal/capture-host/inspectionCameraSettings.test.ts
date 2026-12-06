import type { IAutoMovieInspectionCamera } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { inspectionCameraSettings } from "./inspectionCameraSettings";

describe("inspectionCameraSettings", (): void => {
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

  test("drops the view text that named a recorded camera", (): void => {
    const settings: string | null = inspectionCameraSettings(JSON.stringify(CAMERA));
    assert.notEqual(settings, null);
    assert.equal(
      inspectionCameraSettings(JSON.stringify({ ...CAMERA, view: "orbit:0,10" })),
      settings,
    );
  });

  test("keeps every picture-deciding setting", (): void => {
    const settings: string | null = inspectionCameraSettings(JSON.stringify(CAMERA));
    for (const changed of [
      { ...CAMERA, position: { x: 0, y: 1.5, z: 6 } },
      { ...CAMERA, target: { x: 1, y: 1, z: 0 } },
      { ...CAMERA, up: { x: 0, y: 0, z: 1 } },
      { ...CAMERA, fovDeg: 50 },
      { ...CAMERA, near: 0.2 },
      { ...CAMERA, far: 200 },
      {
        ...CAMERA,
        projection: "orthographic",
        fovDeg: null,
        metresPerPixel: 0.01,
      },
    ] satisfies IAutoMovieInspectionCamera[])
      assert.notEqual(inspectionCameraSettings(JSON.stringify(changed)), settings);
  });

  test("returns null for text that is not a recorded camera", (): void => {
    assert.equal(inspectionCameraSettings("film"), null);
    assert.equal(inspectionCameraSettings("{}"), null);
  });
});
