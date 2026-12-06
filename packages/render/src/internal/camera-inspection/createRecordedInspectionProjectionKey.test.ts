import type { IAutoMovieInspectionCamera } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createInspectionProjectionKey } from "./createInspectionProjectionKey";
import { createRecordedInspectionProjectionKey } from "./createRecordedInspectionProjectionKey";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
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
  projectionIdentity: { width: 640, height: 360, worldToView: IDENTITY, viewToClip: IDENTITY, layers: 1 },
};

describe("createRecordedInspectionProjectionKey", (): void => {
  test("keys a stored camera's projection identity as the live camera would", (): void => {
    assert.equal(
      createRecordedInspectionProjectionKey(JSON.stringify(CAMERA)),
      createInspectionProjectionKey(CAMERA.projectionIdentity),
    );
  });

  test("returns null for no text, unreadable text or a camera stored without a projection identity", (): void => {
    const bare: IAutoMovieInspectionCamera = { ...CAMERA };
    delete bare.projectionIdentity;
    for (const text of [null, "{", JSON.stringify({ ...CAMERA, fovDeg: null }), JSON.stringify(bare)])
      assert.equal(createRecordedInspectionProjectionKey(text), null, String(text));
  });
});
