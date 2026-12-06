import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hasStockCameraAttribute } from "./hasStockCameraAttribute";

describe("hasStockCameraAttribute", (): void => {
  test("refuses a missing attribute", (): void => {
    assert.equal(hasStockCameraAttribute(undefined), false);
  });

  test("accepts a stock buffer attribute", (): void => {
    assert.equal(hasStockCameraAttribute(new THREE.BufferAttribute(new Float32Array(9), 3)), true);
  });

  test("refuses an attribute that overrides a component reader", (): void => {
    const attribute: THREE.BufferAttribute = new THREE.BufferAttribute(new Float32Array(9), 3);
    attribute.getX = (): number => 7;
    assert.equal(hasStockCameraAttribute(attribute), false);
  });

  test("refuses an attribute whose array is a getter", (): void => {
    const attribute: THREE.BufferAttribute = new THREE.BufferAttribute(new Float32Array(9), 3);
    Object.defineProperty(attribute, "array", { get: (): Float32Array => new Float32Array(9) });
    assert.equal(hasStockCameraAttribute(attribute), false);
  });
});
