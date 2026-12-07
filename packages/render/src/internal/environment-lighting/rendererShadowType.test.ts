import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { rendererShadowType } from "./rendererShadowType";

describe("rendererShadowType", (): void => {
  test("draws a pcf filter with the percentage-closer shadow map", (): void => {
    assert.equal(rendererShadowType("pcf"), THREE.PCFShadowMap);
  });

  test("draws a vsm filter with the variance shadow map", (): void => {
    assert.equal(rendererShadowType("vsm"), THREE.VSMShadowMap);
  });
});
