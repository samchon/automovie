import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rendererShadowType } from "./rendererShadowType";

describe("rendererShadowType", (): void => {
  test("draws a pcf filter with the percentage-closer shadow map", (): void => {
    assert.equal(rendererShadowType("pcf"), THREE.PCFShadowMap);
  });

  test("draws a vsm filter with the variance shadow map", (): void => {
    assert.equal(rendererShadowType("vsm"), THREE.VSMShadowMap);
  });
});
