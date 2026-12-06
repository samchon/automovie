import type { AutoMovieVector3Tuple, IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { transformRecoveryMapPoint } from "./transformRecoveryMapPoint";

test("keeps the rotation-only point separate from its translated camera coordinates", (): void => {
  const pose: IAutoMovieRecoveryMapPose = {
    rotation: [0, -1, 0, 1, 0, 0, 0, 0, 1],
    translation: [5, -1, 2],
  };
  const point: AutoMovieVector3Tuple = [2, 3, 4];
  const selected = transformRecoveryMapPoint(pose, point);

  // A quarter turn about +Z maps (x,y,z) to (-y,x,z).
  assert.deepEqual(selected.rotated, [-3, 2, 4]);
  assert.deepEqual(selected.camera, [2, 1, 6]);
  selected.rotated[0] = 100;
  assert.deepEqual(selected.camera, [2, 1, 6]);
  assert.deepEqual(point, [2, 3, 4]);
  assert.deepEqual(pose.translation, [5, -1, 2]);
});
