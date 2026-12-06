import type { IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { toeDown } from "./toeDown";

describe("toeDown", (): void => {
  const toe = (rotation: IAutoMovieResolvedBone["worldRotation"]): IAutoMovieResolvedBone => ({
    bone: "leftToes",
    localRotation: rotation,
    worldPosition: { x: 0, y: 0, z: 0 },
    worldRotation: rotation,
  });
  const close = (a: IAutoMovieVector3 | undefined, b: IAutoMovieVector3): void => {
    assert.ok(a !== undefined);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-12, JSON.stringify(a));
  };

  test("reads no down for a rig without the toe", (): void => {
    assert.equal(toeDown(undefined), undefined);
  });

  test("reads world down unchanged in an unturned toe", (): void => {
    close(toeDown(toe({ x: 0, y: 0, z: 0, w: 1 })), { x: 0, y: -1, z: 0 });
  });

  test("reads world down in the toe's frame under a quarter turn", (): void => {
    // The toe turned +90° about +x carries its +z onto world −y.
    const s: number = Math.SQRT1_2;
    close(toeDown(toe({ x: s, y: 0, z: 0, w: s })), { x: 0, y: 0, z: 1 });
  });
});
