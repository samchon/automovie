import type { IAutoMovieInspectionCamera } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { decodeRecordedInspectionCamera } from "./decodeRecordedInspectionCamera";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

const PERSPECTIVE: IAutoMovieInspectionCamera = {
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

function decode(value: unknown): ReturnType<typeof decodeRecordedInspectionCamera> {
  return decodeRecordedInspectionCamera(JSON.stringify(value));
}

function reason(value: unknown): string {
  const result = decode(value);
  assert.equal(result.success, false);
  return result.success ? "" : result.reason;
}

describe("decodeRecordedInspectionCamera", (): void => {
  test("decodes a perspective camera and an orthographic camera with a projection identity", (): void => {
    assert.deepEqual(decode(PERSPECTIVE), { success: true, value: PERSPECTIVE });
    const orthographic: IAutoMovieInspectionCamera = {
      ...PERSPECTIVE,
      projection: "orthographic",
      fovDeg: null,
      metresPerPixel: 0.01,
      projectionIdentity: { width: 640, height: 360, worldToView: IDENTITY, viewToClip: IDENTITY, layers: 1 },
    };
    assert.deepEqual(decode(orthographic), { success: true, value: orthographic });
  });

  test("refuses text that is not JSON or not an object", (): void => {
    const notJson = decodeRecordedInspectionCamera("{");
    assert.ok(!notJson.success && notJson.reason.startsWith("The recorded camera is not JSON: "));
    for (const value of [null, [], 3, "camera"]) assert.equal(reason(value), "The recorded camera is not an object");
  });

  test("names every member a camera does not have", (): void => {
    assert.equal(reason({ ...PERSPECTIVE, zoom: 2, roll: 0 }), "The recorded camera has members a camera does not: zoom, roll");
  });

  test("refuses a missing view, a malformed pose vector or a missing clip distance", (): void => {
    for (const broken of [
      { ...PERSPECTIVE, view: 1 },
      { ...PERSPECTIVE, position: { x: 0, y: 0 } },
      { ...PERSPECTIVE, target: { x: 0, y: 0, z: 0, w: 1 } },
      { ...PERSPECTIVE, up: null },
      { ...PERSPECTIVE, near: "0.1" },
      { ...PERSPECTIVE, far: undefined },
    ])
      assert.equal(reason(broken), "The recorded camera lacks a view, a pose or its clip distances");
  });

  test("refuses a projection paired with the other projection's lens setting", (): void => {
    for (const broken of [
      { ...PERSPECTIVE, metresPerPixel: 0.01 },
      { ...PERSPECTIVE, fovDeg: null },
      { ...PERSPECTIVE, projection: "orthographic" },
      { ...PERSPECTIVE, projection: "fisheye" },
    ])
      assert.equal(reason(broken), "The recorded camera pairs its projection with the wrong lens setting");
  });

  test("refuses a projection identity with a short matrix, a stray member or a missing layer mask", (): void => {
    const identity = { width: 640, height: 360, worldToView: IDENTITY, viewToClip: IDENTITY, layers: 1 };
    for (const broken of [
      { ...identity, viewToClip: IDENTITY.slice(1) },
      { ...identity, worldToView: [...IDENTITY.slice(1), "1"] },
      { ...identity, depth: 24 },
      { width: 640, height: 360, worldToView: IDENTITY, viewToClip: IDENTITY },
      null,
    ])
      assert.equal(reason({ ...PERSPECTIVE, projectionIdentity: broken }), "The recorded camera has a projection identity that is not one");
  });
});
