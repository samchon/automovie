import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rendererToneMapping } from "./rendererToneMapping";

describe("rendererToneMapping", (): void => {
  test("maps every scene tone curve to its renderer tone mapping", (): void => {
    assert.equal(rendererToneMapping("none"), THREE.NoToneMapping);
    assert.equal(rendererToneMapping("acesFilmic"), THREE.ACESFilmicToneMapping);
    assert.equal(rendererToneMapping("agx"), THREE.AgXToneMapping);
    assert.equal(rendererToneMapping("neutral"), THREE.NeutralToneMapping);
  });
});
