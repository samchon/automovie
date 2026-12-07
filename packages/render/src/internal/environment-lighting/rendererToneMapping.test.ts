import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { rendererToneMapping } from "./rendererToneMapping";

describe("rendererToneMapping", (): void => {
  test("maps every scene tone curve to its renderer tone mapping", (): void => {
    assert.equal(rendererToneMapping("none"), THREE.NoToneMapping);
    assert.equal(rendererToneMapping("acesFilmic"), THREE.ACESFilmicToneMapping);
    assert.equal(rendererToneMapping("agx"), THREE.AgXToneMapping);
    assert.equal(rendererToneMapping("neutral"), THREE.NeutralToneMapping);
  });
});
