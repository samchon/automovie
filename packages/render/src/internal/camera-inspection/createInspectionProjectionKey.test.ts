import type { IAutoMovieInspectionCamera } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createInspectionProjectionKey } from "./createInspectionProjectionKey";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const PROJECTION: IAutoMovieInspectionCamera.IProjectionIdentity = {
  width: 640,
  height: 360,
  worldToView: IDENTITY,
  viewToClip: IDENTITY,
  layers: 3,
};

describe("createInspectionProjectionKey", (): void => {
  test("keys the raster, both matrices and the layer mask in a fixed order", (): void => {
    assert.equal(createInspectionProjectionKey(PROJECTION), JSON.stringify([640, 360, IDENTITY, IDENTITY, 3]));
  });

  test("keys equal identities alike whatever their member order, and tells each field apart", (): void => {
    const reordered: IAutoMovieInspectionCamera.IProjectionIdentity = {
      layers: 3,
      viewToClip: IDENTITY,
      worldToView: IDENTITY,
      height: 360,
      width: 640,
    };
    const key: string | null = createInspectionProjectionKey(PROJECTION);
    assert.equal(createInspectionProjectionKey(reordered), key);
    for (const changed of [
      { ...PROJECTION, width: 641 },
      { ...PROJECTION, height: 361 },
      { ...PROJECTION, worldToView: IDENTITY.map((value: number, index: number): number => (index === 12 ? 1 : value)) },
      { ...PROJECTION, viewToClip: IDENTITY.map((value: number, index: number): number => (index === 0 ? 2 : value)) },
      { ...PROJECTION, layers: 1 },
    ])
      assert.notEqual(createInspectionProjectionKey(changed), key);
  });

  test("returns null without a projection identity", (): void => {
    assert.equal(createInspectionProjectionKey(undefined), null);
  });
});
