import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { toThreeVector } from "./toThreeVector";

describe("toThreeVector", (): void => {
  test("copies the three components into a new Three vector, independent of the source", (): void => {
    const source: { x: number; y: number; z: number } = { x: 1.5, y: -2, z: 3e-3 };
    const out: THREE.Vector3 = toThreeVector(source);
    assert.deepEqual(out.toArray(), [1.5, -2, 3e-3]);
    source.x = 99;
    out.y = 7;
    assert.equal(out.x, 1.5);
    assert.equal(source.y, -2);
  });
});
