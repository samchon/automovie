import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isColor } from "./isColor";

describe("isColor", (): void => {
  test("tells a colour background from a texture background", (): void => {
    assert.equal(isColor(new THREE.Color(0x102030)), true);
    assert.equal(isColor(new THREE.Texture()), false);
    assert.equal(isColor(new THREE.CubeTexture()), false);
    assert.equal(isColor(new THREE.DataTexture()), false);
  });
});
