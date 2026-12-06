import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { isAutoMovieSkinnedMesh } from "./isAutoMovieSkinnedMesh";

describe("isAutoMovieSkinnedMesh", (): void => {
  test("recognizes only this package's skinned mesh, whatever its skinning method", (): void => {
    assert.equal(isAutoMovieSkinnedMesh(new PosedSkinnedMesh()), true);
    assert.equal(isAutoMovieSkinnedMesh(new PosedSkinnedMesh(undefined, undefined, "dual-quaternion")), true);
  });

  test("rejects three's own skinned mesh and a plain mesh", (): void => {
    assert.equal(isAutoMovieSkinnedMesh(new THREE.SkinnedMesh()), false);
    assert.equal(isAutoMovieSkinnedMesh(new THREE.Mesh()), false);
  });
});
