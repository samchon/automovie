import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { wrapMode } from "./wrapMode";

describe("wrapMode", (): void => {
  test("maps each authored wrap to its renderer wrapping", (): void => {
    assert.equal(wrapMode("clamp"), THREE.ClampToEdgeWrapping);
    assert.equal(wrapMode("repeat"), THREE.RepeatWrapping);
    assert.equal(wrapMode("mirror"), THREE.MirroredRepeatWrapping);
  });
});
