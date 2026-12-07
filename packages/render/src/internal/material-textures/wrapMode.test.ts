import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { wrapMode } from "./wrapMode";

describe("wrapMode", (): void => {
  test("maps each authored wrap to its renderer wrapping", (): void => {
    assert.equal(wrapMode("clamp"), THREE.ClampToEdgeWrapping);
    assert.equal(wrapMode("repeat"), THREE.RepeatWrapping);
    assert.equal(wrapMode("mirror"), THREE.MirroredRepeatWrapping);
  });
});
