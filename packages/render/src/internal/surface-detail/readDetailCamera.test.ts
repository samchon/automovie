import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { IAutoMovieResolvedCamera, IAutoMovieSurfaceDetail } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readDetailCamera } from "./readDetailCamera";

const camera: IAutoMovieResolvedCamera = {
  position: { x: 1, y: 2, z: 3 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const projection = { left: -1, right: 3, bottom: -1, top: 2, near: 1, far: 50 };

test("states a shifted aperture and its delivery window in the smallest centred gate", (): void => {
  const whole: IAutoMovieSurfaceDetail.ICamera = readDetailCamera({ camera, projection }, undefined, 720);
  assert.ok(nclose(AutoMovieGeometryMath.tan((whole.fovY * Math.PI) / 360), 2, 1e-12));
  assert.deepEqual(
    [whole.camera, whole.aspect, whole.near, whole.far, whole.height],
    [camera, 1.5, 1, 50, 720],
  );
  assert.deepEqual(whole.crop, { left: 1 / 3, top: 0, right: 1, bottom: 0.75 });

  const cut: IAutoMovieSurfaceDetail.ICamera = readDetailCamera(
    { camera, projection }, { left: 0.25, top: 0, right: 0.75, bottom: 0.5 }, 360,
  );
  assert.equal(cut.aspect, 1);
  assert.deepEqual(cut.crop, { left: 0.5, top: 0, right: 1, bottom: 0.375 });
});
