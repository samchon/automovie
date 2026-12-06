import type { IAutoMovieInspectionCamera, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formatInspectionCameraView } from "./formatInspectionCameraView";

describe("formatInspectionCameraView", (): void => {
  function camera(
    position: IAutoMovieVector3,
    up: IAutoMovieVector3,
    metresPerPixel: number | null = null,
  ): IAutoMovieInspectionCamera {
    return {
      view: "recorded",
      projection: metresPerPixel === null ? "perspective" : "orthographic",
      position,
      target: { x: 0, y: 0, z: 0 },
      up,
      fovDeg: 40,
      metresPerPixel,
      near: 0.1,
      far: 100,
    };
  }

  test("omits an up that world +Y already gives along the line of sight", (): void => {
    // Looking from (0, 3, 4) at the origin, +Y without its part along the
    // sight (0, -0.6, -0.8) is (0, 0.64, -0.48), the unit (0, 0.8, -0.6); the
    // recorded up only has to point the same way.
    const cases: readonly (readonly [string, IAutoMovieInspectionCamera, string])[] = [
      ["level", camera({ x: 0, y: 0, z: 5 }, { x: 0, y: 2, z: 0 }), "0,0,5:0,0,0"],
      ["tilted", camera({ x: 0, y: 3, z: 4 }, { x: 0, y: 0.8, z: -0.6 }), "0,3,4:0,0,0"],
      [
        "orthographic",
        camera({ x: 0, y: 0, z: 5 }, { x: 0, y: 1, z: 0 }, 0.125),
        "0,0,5:0,0,0@ortho=0.125",
      ],
    ];
    for (const [name, recorded, text] of cases)
      assert.equal(formatInspectionCameraView(recorded), text, name);
  });

  test("writes the recorded up when it rolls the picture or the sight is vertical", (): void => {
    const cases: readonly (readonly [string, IAutoMovieInspectionCamera, string])[] = [
      ["rolled", camera({ x: 0, y: 0, z: 5 }, { x: 1, y: 0, z: 0 }), "0,0,5:0,0,0@up=1,0,0"],
      // The tilted sight's +Y, unprojected, is not its picture's up.
      ["unprojected", camera({ x: 0, y: 3, z: 4 }, { x: 0, y: 1, z: 0 }), "0,3,4:0,0,0@up=0,1,0"],
      // Straight down, +Y lies on the sight and orients nothing.
      ["vertical", camera({ x: 0, y: 5, z: 0 }, { x: 0, y: 0, z: -1 }), "0,5,0:0,0,0@up=0,0,-1"],
    ];
    for (const [name, recorded, text] of cases)
      assert.equal(formatInspectionCameraView(recorded), text, name);
  });
});
