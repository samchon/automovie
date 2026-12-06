import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isVector4 } from "./isVector4";

describe("isVector4", (): void => {
  test("tells a four-component vector from a three-component one", (): void => {
    assert.equal(isVector4(new THREE.Vector4(1, 2, 3, 4)), true);
    assert.equal(isVector4(new THREE.Vector3(1, 2, 3)), false);
  });
});
